"""Messaging endpoints — conversations and messages."""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.db import get_supabase
from app.deps import CurrentUser, get_current_user, require_approved_freelancer
from app.schemas.message import ConversationItem, DirectConversationRequest, MessageItem, SendMessageRequest

router = APIRouter(prefix="/messages", tags=["Messages"])


def _resolve_other_party(conversation: dict, my_id: str) -> str:
    """Return the name of the person who isn't the current user."""
    if conversation["client_id"] == my_id:
        other_id = conversation["freelancer_id"]
    else:
        other_id = conversation["client_id"]
    return other_id


def _load_party_name(user_id: str, supabase: Client) -> str:
    resp = (
        supabase.table("profiles")
        .select("full_name")
        .eq("id", user_id)
        .maybe_single()
        .execute()
    )
    return resp.data.get("full_name") if resp.data else "Unknown"


def _verify_participant(conversation_id: str, user_id: str, supabase: Client) -> dict:
    """
    Load a conversation and verify the caller is a participant.

    Accepts both clients and approved freelancers — the participant check
    (client_id or freelancer_id == user_id) is the actual authorization gate.
    Returns the conversation row or raises 403/404.
    """
    conv_resp = (
        supabase.table("conversations")
        .select("id, client_id, freelancer_id, project_id")
        .eq("id", conversation_id)
        .maybe_single()
        .execute()
    )
    if not conv_resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    conv = conv_resp.data
    if user_id not in (conv["client_id"], conv["freelancer_id"]):
        raise HTTPException(status.HTTP_403_FORBIDDEN,
                            detail="You are not a participant in this conversation.")
    return conv


# ── conversations list ────────────────────────────────────────────────────────


@router.get("/conversations", response_model=List[ConversationItem])
async def list_conversations(
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Return all conversations for the current freelancer."""
    resp = (
        supabase.table("conversations")
        .select("*")
        .or_(f"client_id.eq.{user.user_id},freelancer_id.eq.{user.user_id}")
        .order("updated_at", desc=True)
        .execute()
    )
    rows = resp.data or []
    items = []
    for c in rows:
        other_id = _resolve_other_party(c, user.user_id)
        other_name = _load_party_name(other_id, supabase)

        # Last message
        last_msg_resp = (
            supabase.table("messages")
            .select("body, created_at")
            .eq("conversation_id", c["id"])
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        last_message = last_msg_resp.data[0]["body"] if last_msg_resp.data else None
        last_at = last_msg_resp.data[0]["created_at"] if last_msg_resp.data else c.get("created_at")

        # Unread count (messages not from me and not read)
        unread_resp = (
            supabase.table("messages")
            .select("id", count="exact")
            .eq("conversation_id", c["id"])
            .neq("sender_id", user.user_id)
            .is_("read_at", "null")
            .execute()
        )
        unread = unread_resp.count or 0

        # Project title (optional)
        project_title = None
        if c.get("project_id"):
            proj_resp = (
                supabase.table("projects")
                .select("title")
                .eq("id", c["project_id"])
                .maybe_single()
                .execute()
            )
            if proj_resp.data:
                project_title = proj_resp.data["title"]

        items.append(ConversationItem(
            id=c["id"],
            project_id=c.get("project_id"),
            project_title=project_title,
            other_party_name=other_name,
            other_party_id=other_id,
            last_message=last_message,
            last_message_at=last_at,
            unread_count=unread,
        ))
    return items


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageItem])
async def get_messages(
    conversation_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Return all messages in a conversation (participant check; clients + freelancers)."""
    _verify_participant(conversation_id, user.user_id, supabase)

    resp = (
        supabase.table("messages")
        .select("*")
        .eq("conversation_id", conversation_id)
        .order("created_at")
        .execute()
    )
    rows = resp.data or []
    return [
        MessageItem(
            id=r["id"],
            conversation_id=r["conversation_id"],
            sender_id=r["sender_id"],
            body=r["body"],
            created_at=r["created_at"],
            read_at=r.get("read_at"),
            is_mine=(r["sender_id"] == user.user_id),
        )
        for r in rows
    ]


@router.post("/conversations/{conversation_id}/messages", response_model=MessageItem, status_code=201)
async def send_message(
    conversation_id: str,
    body: SendMessageRequest,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Send a message in a conversation (participant check; clients + freelancers)."""
    _verify_participant(conversation_id, user.user_id, supabase)

    resp = supabase.table("messages").insert({
        "conversation_id": conversation_id,
        "sender_id": user.user_id,
        "body": body.body,
    }).execute()

    # Assign row immediately after the successful insert so it is available
    # everywhere below, including the notification block.
    row = resp.data[0]

    supabase.table("conversations").update({"updated_at": "now()"}).eq("id", conversation_id).execute()

    # Notify the other participant.
    # Uses user.user_id (the authenticated sender) — never the now-defined row
    # — so there is no reliance on the insert response for the sender identity.
    try:
        conv = _verify_participant(conversation_id, user.user_id, supabase)
        other_id = (
            conv["freelancer_id"] if user.user_id == conv["client_id"]
            else conv["client_id"]
        )
        supabase.table("notifications").insert({
            "user_id": other_id,
            "type":    "new_message",
            "body":    "You have a new project message.",
            "read":    False,
        }).execute()
    except Exception as exc:
        # Notification failure must never break successful message delivery.
        # Log the error server-side so it is visible in backend logs without
        # exposing any sensitive detail to the caller.
        import logging
        logging.getLogger(__name__).warning(
            "new_message notification failed for conversation %s: %s",
            conversation_id, exc,
        )
    return MessageItem(
        id=row["id"],
        conversation_id=row["conversation_id"],
        sender_id=row["sender_id"],
        body=row["body"],
        created_at=row["created_at"],
        read_at=row.get("read_at"),
        is_mine=True,
    )


@router.post("/conversations/{conversation_id}/read", status_code=204)
async def mark_conversation_read(
    conversation_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """Mark all messages from the other party as read."""
    _verify_participant(conversation_id, user.user_id, supabase)

    supabase.table("messages").update({"read_at": "now()"}).eq(
        "conversation_id", conversation_id
    ).neq("sender_id", user.user_id).is_("read_at", "null").execute()


# ── Direct conversation: get-or-create ───────────────────────────────────────
# Declared before /{conversation_id}/... routes so "direct" is matched
# literally (same ordering rule as "for-project").
#
# SCHEMA NOTE: The conversations table uses fixed column names `client_id`
# and `freelancer_id` inherited from the original project-based design.
# For direct (non-project) conversations these columns are GENERIC PARTICIPANT
# SLOTS with no role meaning.  Deterministic UUID ordering is applied so the
# canonical pair (smaller UUID → client_id, larger UUID → freelancer_id) is
# always consistent, allowing the unique index
# `conversations_direct_pair_idx` to enforce one conversation per pair.
#
# DEPLOYMENT PREREQUISITE: the unique index
#   conversations_direct_pair_idx (created by migration
#   20261024000005_conversation_unique_indexes.sql)
# must be applied to the live database before this endpoint is used in
# production.  Without it, the application-level SELECT-before-INSERT guard
# still prevents most duplicates but cannot protect against concurrent races.

@router.post("/conversations/direct", response_model=ConversationItem, status_code=200)
async def get_or_create_direct_conversation(
    body: DirectConversationRequest,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return an existing direct conversation between the authenticated user and
    `other_user_id`, or create one if none exists.  Idempotent.

    Supports all role combinations:
      Client ↔ Freelancer, Client ↔ Client, Freelancer ↔ Freelancer.

    Authorization:
      - Caller must be authenticated.
      - other_user_id must differ from the caller's own user_id.
      - other_user_id must exist in profiles with role 'client' or 'freelancer'.
      - Only the two participants can access the resulting conversation
        (enforced by _verify_participant and existing RLS policies).

    Participant slot assignment (legacy column names, no role semantics):
      - The lexicographically smaller UUID string → client_id.
      - The lexicographically larger UUID string  → freelancer_id.
      This ordering is deterministic and consistent regardless of who initiates.

    Concurrency:
      - Application guard: SELECT-before-INSERT.
      - Database guard: unique index conversations_direct_pair_idx
        (WHERE project_id IS NULL) catches concurrent inserts and returns a
        unique-constraint violation, which this handler translates to a 200
        response by fetching the already-created conversation.
    """
    other_user_id = body.other_user_id

    # ── 1. Self-message check ──────────────────────────────────────────────────
    if other_user_id == user.user_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="You cannot start a conversation with yourself.",
        )

    # ── 2. Verify target user exists and has an eligible role ──────────────────
    target_resp = (
        supabase.table("profiles")
        .select("id, full_name, role")
        .eq("id", other_user_id)
        .maybe_single()
        .execute()
    )
    if not target_resp.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Target user not found.",
        )

    target = target_resp.data
    eligible_roles = {"client", "freelancer"}
    if target.get("role") not in eligible_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Cannot message users with role '{target.get('role')}'.",
        )

    # ── 3. Deterministic participant slot assignment ───────────────────────────
    # Always assign the lexicographically smaller UUID to client_id and the
    # larger to freelancer_id.  This canonical ordering makes the pair
    # (A, B) identical to (B, A) for the LEAST/GREATEST unique index.
    slot_a, slot_b = (
        (user.user_id, other_user_id)
        if user.user_id < other_user_id
        else (other_user_id, user.user_id)
    )
    # slot_a → client_id column, slot_b → freelancer_id column
    # (column names are legacy; they carry no role meaning in direct convs)

    # ── 4. Look for an existing direct conversation ───────────────────────────
    # A direct conversation has project_id IS NULL and the same canonical pair.
    existing_resp = (
        supabase.table("conversations")
        .select("*")
        .eq("client_id",    slot_a)
        .eq("freelancer_id", slot_b)
        .is_("project_id", "null")
        .execute()
    )

    if existing_resp.data:
        conv = existing_resp.data[0]
    else:
        # ── 5. Create a new direct conversation ──────────────────────────────
        # If two requests race here the unique index (deployed as part of
        # 20261024000005_conversation_unique_indexes.sql) will reject the
        # second INSERT with a unique-constraint violation (psycopg2 error
        # 23505).  We catch that and fall back to fetching the existing row.
        try:
            insert_resp = supabase.table("conversations").insert({
                "project_id":    None,   # NULL = direct conversation
                "client_id":     slot_a,
                "freelancer_id": slot_b,
            }).execute()
            conv = insert_resp.data[0]
        except Exception as exc:
            exc_str = str(exc)
            # unique_violation (23505) or duplicate key
            if "23505" in exc_str or "unique" in exc_str.lower() or "duplicate" in exc_str.lower():
                # Another request won the race — fetch the row it created
                fallback = (
                    supabase.table("conversations")
                    .select("*")
                    .eq("client_id",    slot_a)
                    .eq("freelancer_id", slot_b)
                    .is_("project_id", "null")
                    .execute()
                )
                if not fallback.data:
                    raise HTTPException(
                        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                        detail="Conversation creation conflict could not be resolved.",
                    )
                conv = fallback.data[0]
            else:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to create conversation: {exc}",
                )

    # ── 6. Build response ─────────────────────────────────────────────────────
    other_name = target["full_name"] or "User"

    last_msg_resp = (
        supabase.table("messages")
        .select("body, created_at")
        .eq("conversation_id", conv["id"])
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    last_message = last_msg_resp.data[0]["body"]     if last_msg_resp.data else None
    last_at      = last_msg_resp.data[0]["created_at"] if last_msg_resp.data else conv.get("created_at")

    return ConversationItem(
        id=conv["id"],
        project_id=None,
        project_title=None,
        other_party_name=other_name,
        other_party_id=other_user_id,
        last_message=last_message,
        last_message_at=last_at,
        unread_count=0,
    )


# ── Project conversation: get-or-create ───────────────────────────────────────
# MUST be declared before /{conversation_id}/... routes so "for-project"
# is matched literally (same ordering rule as the bids router).

@router.post("/conversations/for-project/{project_id}", response_model=ConversationItem, status_code=200)
async def get_or_create_project_conversation(
    project_id: str,
    user: CurrentUser = Depends(get_current_user),
    supabase: Client = Depends(get_supabase),
):
    """
    Return the existing conversation for a project, or create one if it
    doesn't exist yet.  Idempotent — calling it multiple times returns
    the same conversation.

    Authorization:
    - The caller must be either the project owner (client) or the freelancer
      with an accepted bid on this project.
    - Any other caller receives 403.
    - Prevents one client from accessing another client's project conversation.
    - Prevents a freelancer with only a pending/rejected bid from accessing it.
    """
    # Load project to get client_id
    proj_resp = (
        supabase.table("projects")
        .select("id, title, client_id, status")
        .eq("id", project_id)
        .single()
        .execute()
    )
    if not proj_resp.data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Project not found.")
    proj = proj_resp.data

    # Determine roles
    is_project_client = (proj["client_id"] == user.user_id)

    # Find the accepted freelancer for this project
    bid_resp = (
        supabase.table("bids")
        .select("freelancer_id")
        .eq("project_id", project_id)
        .eq("status", "accepted")
        .execute()
    )
    accepted_bid = bid_resp.data[0] if bid_resp.data else None
    accepted_freelancer_id = accepted_bid["freelancer_id"] if accepted_bid else None

    is_accepted_freelancer = (
        user.role == "freelancer" and
        accepted_freelancer_id == user.user_id
    )

    if not is_project_client and not is_accepted_freelancer:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner or the hired freelancer can access this conversation.",
        )

    # We need both parties to create a conversation
    if not accepted_freelancer_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No freelancer has been hired for this project yet.",
        )

    client_id    = proj["client_id"]
    freelancer_id = accepted_freelancer_id

    # Check for existing conversation
    existing = (
        supabase.table("conversations")
        .select("*")
        .eq("project_id", project_id)
        .execute()
    )
    if existing.data:
        conv = existing.data[0]
    else:
        # Create the conversation (idempotent: DB has no unique constraint but
        # we guard with the select above, which is sufficient for this scale)
        insert_resp = supabase.table("conversations").insert({
            "project_id":    project_id,
            "client_id":     client_id,
            "freelancer_id": freelancer_id,
        }).execute()
        conv = insert_resp.data[0]

    # Resolve other-party name relative to the caller
    other_id = freelancer_id if is_project_client else client_id
    other_name = _load_party_name(other_id, supabase)

    # Last message
    last_msg_resp = (
        supabase.table("messages")
        .select("body, created_at")
        .eq("conversation_id", conv["id"])
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    last_message = last_msg_resp.data[0]["body"] if last_msg_resp.data else None
    last_at = last_msg_resp.data[0]["created_at"] if last_msg_resp.data else conv.get("created_at")

    return ConversationItem(
        id=conv["id"],
        project_id=project_id,
        project_title=proj["title"],
        other_party_name=other_name,
        other_party_id=other_id,
        last_message=last_message,
        last_message_at=last_at,
        unread_count=0,
    )

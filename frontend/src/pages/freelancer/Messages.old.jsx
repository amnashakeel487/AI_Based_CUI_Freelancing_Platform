import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, Briefcase, Circle, MessageSquare,
  Paperclip, Search, Send, X,
} from 'lucide-react'
import { Avatar, Card, EmptyState, ErrorState, LoadingState, cn } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getConversations, getMessages, sendMessage, markConversationRead } from '../../services/messagesService'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

// ─── Demo data (shown when backend returns nothing) ────────────────────────────

const DEMO_CONVS = [
  {
    id: 'conv-1',
    other_party_id: 'client-1',
    other_party_name: 'CUI Commerce Society',
    project_id: 'demo-1',
    project_title: 'React E-Commerce Website',
    last_message: 'Can you share the latest mockups?',
    last_message_at: '2026-11-21T14:30:00Z',
    unread_count: 2,
  },
  {
    id: 'conv-2',
    other_party_id: 'client-2',
    other_party_name: 'CS Research Lab',
    project_id: 'demo-2',
    project_title: 'AI Prediction System',
    last_message: 'The accuracy looks great. Well done!',
    last_message_at: '2026-11-21T11:00:00Z',
    unread_count: 0,
  },
  {
    id: 'conv-3',
    other_party_id: 'client-3',
    other_party_name: 'Academic Services Office',
    project_id: 'demo-3',
    project_title: 'REST API Development',
    last_message: 'When can you deliver the auth endpoints?',
    last_message_at: '2026-11-20T16:45:00Z',
    unread_count: 1,
  },
  {
    id: 'conv-4',
    other_party_id: 'client-4',
    other_party_name: 'University IT Department',
    project_id: 'demo-4',
    project_title: 'University Management System',
    last_message: 'Please review the updated requirements doc.',
    last_message_at: '2026-11-19T09:15:00Z',
    unread_count: 0,
  },
]

const DEMO_MESSAGES = {
  'conv-1': [
    { id: 'm1', sender_id: 'client-1', body: 'Hi! Thanks for taking on the e-commerce project.', created_at: '2026-11-21T10:00:00Z', is_mine: false },
    { id: 'm2', sender_id: 'me', body: 'Happy to work on it. I reviewed the requirements — the cart and checkout flow looks straightforward.', created_at: '2026-11-21T10:05:00Z', is_mine: true },
    { id: 'm3', sender_id: 'client-1', body: 'Great. We want mobile-first. Can you show us a rough wireframe first?', created_at: '2026-11-21T10:10:00Z', is_mine: false },
    { id: 'm4', sender_id: 'me', body: 'Of course. I will send mockups for the homepage and product listing page by tomorrow evening.', created_at: '2026-11-21T10:15:00Z', is_mine: true },
    { id: 'm5', sender_id: 'client-1', body: 'Can you share the latest mockups?', created_at: '2026-11-21T14:30:00Z', is_mine: false },
  ],
  'conv-2': [
    { id: 'm6', sender_id: 'me', body: 'I have finished the data preprocessing pipeline. Ready for model training.', created_at: '2026-11-21T08:00:00Z', is_mine: true },
    { id: 'm7', sender_id: 'client-2', body: 'Excellent! What accuracy are you targeting?', created_at: '2026-11-21T08:30:00Z', is_mine: false },
    { id: 'm8', sender_id: 'me', body: 'The initial model achieves 87% on the validation set. I am tuning hyperparameters to push it above 90%.', created_at: '2026-11-21T09:00:00Z', is_mine: true },
    { id: 'm9', sender_id: 'client-2', body: 'The accuracy looks great. Well done!', created_at: '2026-11-21T11:00:00Z', is_mine: false },
  ],
  'conv-3': [
    { id: 'm10', sender_id: 'client-3', body: 'We need the booking and cancellation endpoints ready by Friday.', created_at: '2026-11-20T14:00:00Z', is_mine: false },
    { id: 'm11', sender_id: 'me', body: 'The auth endpoints are done and tested. I will start on booking today.', created_at: '2026-11-20T14:30:00Z', is_mine: true },
    { id: 'm12', sender_id: 'client-3', body: 'When can you deliver the auth endpoints?', created_at: '2026-11-20T16:45:00Z', is_mine: false },
  ],
  'conv-4': [
    { id: 'm13', sender_id: 'client-4', body: 'We have added a new module for faculty leave management. Please check the updated doc.', created_at: '2026-11-19T08:00:00Z', is_mine: false },
    { id: 'm14', sender_id: 'me', body: 'Got it, I will review and update the data model accordingly.', created_at: '2026-11-19T08:45:00Z', is_mine: true },
    { id: 'm15', sender_id: 'client-4', body: 'Please review the updated requirements doc.', created_at: '2026-11-19T09:15:00Z', is_mine: false },
  ],
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function relativeTime(isoStr) {
  if (!isoStr) return ''
  const diff = Date.now() - new Date(isoStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (hours < 24)return `${hours}h ago`
  if (days < 7)  return `${days}d ago`
  return new Date(isoStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function msgTime(isoStr) {
  if (!isoStr) return ''
  return new Date(isoStr).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function normaliseConvs(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return DEMO_CONVS
  return raw
}

function normaliseMsgs(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return null   // null = use demo
  return raw
}

// ─── Conversation row ──────────────────────────────────────────────────────────

function ConvRow({ conv, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-brand-pale/40',
        active && 'bg-brand-pale border-r-2 border-brand'
      )}
    >
      {/* Avatar with unread dot */}
      <div className="relative shrink-0">
        <Avatar name={conv.other_party_name} size="sm" />
        {conv.unread_count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white">
            {conv.unread_count}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-1">
          <p className={cn('truncate text-sm', conv.unread_count > 0 ? 'font-bold text-navy' : 'font-semibold text-navy')}>{conv.other_party_name}</p>
          <span className="shrink-0 text-[11px] text-muted">{relativeTime(conv.last_message_at)}</span>
        </div>
        {conv.project_title && (
          <p className="mb-0.5 flex items-center gap-1 text-[11px] text-brand">
            <Briefcase className="h-2.5 w-2.5" />{conv.project_title}
          </p>
        )}
        <p className={cn('truncate text-xs', conv.unread_count > 0 ? 'font-semibold text-navy' : 'text-muted')}>
          {conv.last_message || 'No messages yet'}
        </p>
      </div>
    </button>
  )
}

// ─── Message bubble ────────────────────────────────────────────────────────────

function MessageBubble({ msg }) {
  const mine = msg.is_mine ?? false
  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div className={cn(
        'max-w-[72%] rounded-2xl px-4 py-2.5 text-sm shadow-sm',
        mine
          ? 'rounded-br-sm bg-brand text-white'
          : 'rounded-bl-sm bg-white text-navy shadow-card'
      )}>
        <p className="leading-relaxed">{msg.body}</p>
        <p className={cn('mt-1 text-right text-[10px]', mine ? 'text-white/70' : 'text-muted')}>
          {msgTime(msg.created_at)}
        </p>
      </div>
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function Messages() {
  // ── URL param — allows ?conv=ID to pre-select a conversation ─────────────
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()   // needed for Realtime conversation-list filter

  // ── server data ──
  const { data: rawConvs, loading, error, reload: reloadConvs } = useAsync(getConversations)

  // ── local state ──
  const [convs,     setConvs]    = useState(null)   // null = use server/demo
  const [sel,       setSel]      = useState(null)
  const [q,         setQ]        = useState('')
  const [messages,  setMessages] = useState([])     // {id, body, is_mine, created_at}
  const [demoMsgs,  setDemoMsgs] = useState({ ...DEMO_MESSAGES })
  const [msgLoading,setMsgLoading]= useState(false)
  const [sending,   setSending]  = useState(false)
  const [text,      setText]     = useState('')
  const [unreadMap, setUnreadMap]= useState({})     // convId → bool  (read in this session)
  const messagesEndRef = useRef(null)
  // Guard so the ?conv= param is only acted on once
  const urlConvHandled = useRef(false)

  const allConvs = convs ?? normaliseConvs(rawConvs)

  // ── current conversation ──
  const cur = allConvs.find(c => c.id === sel)

  // ── filter ──
  const filtered = useMemo(() => {
    if (!q.trim()) return allConvs
    const lq = q.toLowerCase()
    return allConvs.filter(c =>
      c.other_party_name.toLowerCase().includes(lq) ||
      c.project_title?.toLowerCase().includes(lq)
    )
  }, [allConvs, q])

  // ── ?conv= URL param: auto-select conversation once conversations are loaded ──
  // Runs when rawConvs first arrives (or when navigating to Messages with ?conv=).
  // If the conversation ID is not in the list (not a participant or invalid),
  // we silently ignore it and show the normal conversation list.
  useEffect(() => {
    const convId = searchParams.get('conv')
    if (!convId || urlConvHandled.current) return
    if (loading) return          // wait until the list has loaded
    urlConvHandled.current = true
    const found = allConvs.find(c => c.id === convId)
    if (found) {
      selectConv(convId)
    }
    // Remove the param regardless — clean URL after acting on it.
    // useSearchParams replace keeps browser history clean.
    setSearchParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawConvs, loading])        // rawConvs settling is the trigger; selectConv stable via useCallback

  // ── select conversation ──
  const selectConv = useCallback(async (convId) => {
    setSel(convId)
    setMsgLoading(true)
    // Ensure URL param is removed when user navigates to any conversation
    setSearchParams({}, { replace: true })

    // Mark as read locally
    setUnreadMap(prev => ({ ...prev, [convId]: true }))
    setConvs(allConvs.map(c => c.id === convId ? { ...c, unread_count: 0 } : c))

    try {
      const serverMsgs = await getMessages(convId).catch(() => null)
      const normalised = normaliseMsgs(serverMsgs)
      if (normalised) {
        setMessages(normalised)
      } else {
        // Use demo messages
        setMessages((demoMsgs[convId] || []))
      }
      await markConversationRead(convId).catch(() => {})
      reloadConvs()
    } catch {
      setMessages(demoMsgs[convId] || [])
    } finally {
      setMsgLoading(false)
    }
  }, [allConvs, demoMsgs, reloadConvs])

  useEffect(() => {
    if (sel) {
      // Reload messages when sel changes (without calling selectConv again)
    }
  }, [sel])

  // ── Supabase Realtime for real conversations ──
  useEffect(() => {
    if (!sel) return
    const channel = supabase
      .channel(`msg:${sel}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${sel}`,
      }, payload => {
        setMessages(prev =>
          prev.some(m => m.id === payload.new.id) ? prev : [...prev, payload.new]
        )
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [sel])

  // ── Supabase Realtime — conversation list refresh ─────────────────────────
  // Listens for INSERT on the conversations table.  When a new conversation
  // involves the current user (either as client_id or freelancer_id — note
  // these column names are legacy; in direct convs they are just participant
  // slots assigned by canonical UUID ordering), reload the conversation list.
  //
  // Important: Supabase Realtime currently does not support OR filters in
  // postgres_changes filter expressions, so we subscribe without a column
  // filter and check participation in the payload handler.  This is safe
  // because the payload contains the full row and we filter client-side.
  useEffect(() => {
    const myId = user?.id
    if (!myId) return   // not authenticated yet — skip

    const channel = supabase
      .channel(`conv-list:${myId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'conversations' },
        (payload) => {
          const row = payload.new
          // Only act on conversations this user is a participant in.
          // client_id and freelancer_id are the two participant columns
          // (legacy names; no role semantics in direct conversations).
          const isParticipant =
            row.client_id    === myId ||
            row.freelancer_id === myId
          if (!isParticipant) return

          // Reload the full conversation list so the new entry is populated
          // with correct last_message, unread count, and other_party_name.
          // reloadConvs() calls useAsync's reload which re-runs getConversations().
          reloadConvs()
        }
      )
      .subscribe((channelStatus) => {
        if (channelStatus === 'CHANNEL_ERROR') {
          // Realtime unavailable — normal messaging still works via REST.
          // Log a dev-mode warning only; do not surface to the user.
          if (import.meta.env.DEV) {
            console.warn('[Messages] Realtime conversation subscription error — list refresh disabled.')
          }
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, reloadConvs])

  // ── auto-scroll ──
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ── send message ──
  const handleSend = useCallback(async (e) => {
    e?.preventDefault()
    const body = text.trim()
    if (!body || !sel) return
    setSending(true)
    setText('')

    // Optimistic update — add message immediately with temp ID
    const tempId = `temp-${Date.now()}`
    const newMsg = {
      id: tempId,
      sender_id: 'me',
      body,
      created_at: new Date().toISOString(),
      is_mine: true,
    }
    
    setMessages(prev => [...prev, newMsg])

    // Update conversation preview and move to top
    setConvs(prev => {
      const list = (prev ?? allConvs).map(c =>
        c.id === sel ? { ...c, last_message: body, last_message_at: newMsg.created_at } : c
      )
      // move updated conv to top
      const idx = list.findIndex(c => c.id === sel)
      if (idx > 0) {
        const [moved] = list.splice(idx, 1)
        list.unshift(moved)
      }
      return list
    })

    // Update demo messages store
    setDemoMsgs(prev => ({
      ...prev,
      [sel]: [...(prev[sel] || []), newMsg],
    }))

    // Try to send via backend
    try {
      const sent = await sendMessage(sel, body)
      if (sent?.id) {
        // Replace temp message with real one from server
        setMessages(prev => 
          prev.map(m => m.id === tempId ? { ...sent, is_mine: true } : m)
        )
      }
    } catch (err) {
      // On error, keep the optimistic message but maybe show error indicator
      console.error('Failed to send message:', err)
    }

    setSending(false)
  }, [text, sel, allConvs])

  // ── keyboard handling ──
  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // ── loading / error ──
  if (loading && !rawConvs) return (
    <div className="animate-rise space-y-4">
      <div className="h-7 w-32 animate-pulse rounded bg-slate-200" />
      <div className="h-[75vh] animate-pulse rounded-xl bg-slate-100" />
    </div>
  )

  if (error && !rawConvs) return (
    <ErrorState title="Could not load messages" text={error.message} onRetry={reloadConvs} />
  )

  return (
    <div className="animate-rise flex h-[calc(100vh-7rem)] flex-col gap-0 overflow-hidden rounded-xl border border-line bg-white shadow-card">
      {/* Two-panel layout */}
      <div className="grid flex-1 overflow-hidden md:grid-cols-[320px_1fr]">

        {/* ── LEFT: Conversation list ── */}
        <div className={cn(
          'flex flex-col border-r border-line',
          sel ? 'hidden md:flex' : 'flex'
        )}>
          {/* Header */}
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-base font-extrabold text-navy">Messages</h2>
            <p className="text-xs text-muted">Your project conversations</p>
          </div>

          {/* Search */}
          <div className="border-b border-line px-3 py-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search by client or project…"
                className="h-9 w-full rounded-lg border border-line bg-page pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
              {q && (
                <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-navy">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <ul className="flex-1 divide-y divide-line overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="p-6 text-center text-sm text-muted">
                {q ? 'No conversations match your search.' : 'No conversations yet.'}
              </li>
            ) : (
              filtered.map(c => (
                <li key={c.id}>
                  <ConvRow
                    conv={c}
                    active={sel === c.id}
                    onClick={() => selectConv(c.id)}
                  />
                </li>
              ))
            )}
          </ul>

          {/* Demo notice */}
          <div className="border-t border-line px-4 py-2">
            <p className="text-[11px] text-muted">Demo conversations — messages are not sent to real clients.</p>
          </div>
        </div>

        {/* ── RIGHT: Chat window ── */}
        <div className={cn(
          'flex flex-col bg-page',
          !sel ? 'hidden md:flex' : 'flex'
        )}>
          {!cur ? (
            /* Empty state */
            <div className="m-auto flex flex-col items-center gap-3 p-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-pale text-brand">
                <MessageSquare className="h-8 w-8" />
              </span>
              <p className="text-lg font-bold text-navy">Select a conversation</p>
              <p className="max-w-xs text-sm text-muted">
                Choose a conversation from the left panel to read and reply to messages.
              </p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 border-b border-line bg-white px-4 py-3">
                {/* Back button (mobile) */}
                <button onClick={() => setSel(null)} className="text-brand md:hidden">
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className="relative shrink-0">
                  <Avatar name={cur.other_party_name} size="sm" />
                  {/* Demo online indicator */}
                  <Circle className="absolute bottom-0 right-0 h-2.5 w-2.5 fill-ok text-ok" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy">{cur.other_party_name}</p>
                  {cur.project_title && (
                    <p className="flex items-center gap-1 text-xs text-muted">
                      <Briefcase className="h-3 w-3" />{cur.project_title}
                    </p>
                  )}
                </div>

                <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-ok sm:inline">
                  Demo
                </span>
              </div>

              {/* Project context strip */}
              {cur.project_title && (
                <div className="flex items-center gap-2 border-b border-line/50 bg-brand-pale/40 px-4 py-2 text-xs text-brand">
                  <Briefcase className="h-3 w-3 shrink-0" />
                  Project: <span className="font-semibold">{cur.project_title}</span>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {msgLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <span className="text-sm text-muted">Loading messages…</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center py-8">
                    <p className="text-sm text-muted">No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map(m => <MessageBubble key={m.id} msg={m} />)
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="border-t border-line bg-white p-3">
                <div className="flex items-end gap-2 rounded-xl border border-line bg-page px-3 py-2 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
                  {/* Attachment icon (demo only — no file upload) */}
                  <button
                    type="button"
                    title="Attachments are not available in demo mode"
                    className="mb-1 shrink-0 text-muted hover:text-brand transition-colors"
                    onClick={() => alert('File attachments are not available in demo mode.')}
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>

                  <textarea
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Write a message… (Enter to send, Shift+Enter for new line)"
                    rows={1}
                    className="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent text-sm text-navy placeholder:text-muted focus:outline-none"
                    disabled={sending}
                    style={{ lineHeight: '1.5' }}
                  />

                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={sending || !text.trim()}
                    className={cn(
                      'mb-0.5 shrink-0 rounded-lg p-2 transition-colors',
                      text.trim()
                        ? 'bg-brand text-white hover:bg-brand-dark'
                        : 'bg-slate-100 text-muted'
                    )}
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-center text-[11px] text-muted">
                  Demo mode — messages are not delivered to real clients.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

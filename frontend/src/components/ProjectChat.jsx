/**
 * ProjectChat — reusable in-workspace messaging panel.
 *
 * Used by:
 *   • ClientWorkspace.jsx  (/client/projects/:id/workspace — Messages tab)
 *   • Work.jsx             (/freelancer/active/:id — Messages tab)
 *
 * Props:
 *   projectId   {string}   The project ID to look up / create the conversation for.
 *   myUserId    {string}   The authenticated user's ID (to show "sent" alignment).
 *   myName      {string}   Display name of the current user (for empty state).
 *
 * Data flow:
 *   1. POST /messages/conversations/for-project/{projectId}  → ConversationItem
 *   2. GET  /messages/conversations/{id}/messages            → MessageItem[]
 *   3. POST /messages/conversations/{id}/messages            → MessageItem (send)
 *   4. Supabase Realtime subscription on the messages table for live updates.
 *   5. POST /messages/conversations/{id}/read                → 204 (on focus)
 */
import { useEffect, useRef, useState } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import { Button, ErrorState, LoadingState, cn } from './ui'
import {
  getOrCreateProjectConversation,
  getMessages,
  sendMessage,
  markConversationRead,
} from '../services/messagesService'
import { supabase } from '../lib/supabase'
import { clearApiCache } from '../services/api'

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtTime(d) {
  if (!d) return ''
  const date = new Date(d)
  const today = new Date()
  const isToday = date.toDateString() === today.toDateString()
  if (isToday) return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' +
    date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function Initials({ name = '?' }) {
  const init = name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] font-bold text-white">
      {init}
    </span>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ProjectChat({ projectId, myUserId, myName = 'You' }) {
  const [conv,     setConv]     = useState(null)
  const [messages, setMessages] = useState([])
  const [convErr,  setConvErr]  = useState(null)
  const [msgErr,   setMsgErr]   = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [input,    setInput]    = useState('')
  const [sending,  setSending]  = useState(false)

  const bottomRef = useRef(null)
  const inputRef  = useRef(null)

  // ── Load conversation + messages ──────────────────────────────────────────
  useEffect(() => {
    if (!projectId) return
    let cancelled = false

    setLoading(true)
    setConvErr(null)
    setMsgErr(null)

    getOrCreateProjectConversation(projectId)
      .then(c => {
        if (cancelled) return
        setConv(c)
        return getMessages(c.id)
      })
      .then(msgs => {
        if (!cancelled && msgs) setMessages(msgs)
      })
      .catch(e => {
        if (!cancelled) setConvErr(e?.message ?? 'Could not load conversation.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [projectId])

  // ── Supabase Realtime subscription ───────────────────────────────────────
  useEffect(() => {
    if (!conv?.id) return

    const channel = supabase
      .channel(`project-chat-${conv.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conv.id}` },
        (payload) => {
          const row = payload.new
          setMessages(prev => {
            // Avoid duplicates (we may have added it optimistically)
            if (prev.some(m => m.id === row.id)) return prev
            return [...prev, {
              id:              row.id,
              conversation_id: row.conversation_id,
              sender_id:       row.sender_id,
              body:            row.body,
              created_at:      row.created_at,
              read_at:         row.read_at,
              is_mine:         row.sender_id === myUserId,
            }]
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [conv?.id, myUserId])

  // ── Auto-scroll to latest message ────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ── Mark read on mount/focus ──────────────────────────────────────────────
  useEffect(() => {
    if (!conv?.id) return
    markConversationRead(conv.id).catch(() => {})
  }, [conv?.id])

  // ── Send ──────────────────────────────────────────────────────────────────
  const handleSend = async () => {
    const text = input.trim()
    if (!text || !conv?.id || sending) return

    // Optimistic update
    const optimistic = {
      id:              `opt-${Date.now()}`,
      conversation_id: conv.id,
      sender_id:       myUserId,
      body:            text,
      created_at:      new Date().toISOString(),
      is_mine:         true,
    }
    setMessages(prev => [...prev, optimistic])
    setInput('')
    setSending(true)
    setMsgErr(null)

    try {
      const sent = await sendMessage(conv.id, text)
      clearApiCache()
      // Replace optimistic with real row
      setMessages(prev => prev.map(m => m.id === optimistic.id ? { ...sent, is_mine: true } : m))
    } catch (e) {
      setMsgErr(e?.message ?? 'Failed to send message.')
      // Remove optimistic on failure
      setMessages(prev => prev.filter(m => m.id !== optimistic.id))
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) return <LoadingState label="Loading messages…" />
  if (convErr) return (
    <ErrorState title="Could not load conversation" text={convErr}
      onRetry={() => window.location.reload()} />
  )
  if (!conv)   return (
    <ErrorState title="Conversation unavailable"
      text="No conversation was found for this project." />
  )

  return (
    <div className="flex flex-col rounded-xl border border-line bg-white shadow-card"
      style={{ height: 'clamp(400px, 60vh, 640px)' }}>

      {/* Header */}
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <MessageSquare className="h-4 w-4 text-brand" />
        <p className="text-sm font-bold text-navy">
          {conv.other_party_name ?? 'Project Chat'}
        </p>
        {conv.project_title && (
          <span className="ml-auto text-xs text-muted">{conv.project_title}</span>
        )}
      </div>

      {/* Message list */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted">
            <MessageSquare className="h-8 w-8 opacity-30" />
            <p className="text-sm">No messages yet. Send the first one!</p>
          </div>
        ) : (
          messages.map(m => {
            const mine = m.sender_id === myUserId
            return (
              <div key={m.id}
                className={cn('flex items-end gap-2', mine ? 'flex-row-reverse' : 'flex-row')}>
                {!mine && <Initials name={conv.other_party_name} />}
                <div className={cn(
                  'max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  mine
                    ? 'rounded-br-sm bg-brand text-white'
                    : 'rounded-bl-sm bg-page text-navy'
                )}>
                  <p>{m.body}</p>
                  <p className={cn('mt-1 text-[10px]', mine ? 'text-blue-100' : 'text-muted')}>
                    {fmtTime(m.created_at)}
                  </p>
                </div>
                {mine && <Initials name={myName} />}
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error banner */}
      {msgErr && (
        <div role="alert"
          className="mx-4 mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-bad">
          {msgErr}
        </div>
      )}

      {/* Input */}
      <div className="flex items-end gap-2 border-t border-line p-3">
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message… (Enter to send, Shift+Enter for new line)"
          aria-label="Message input"
          className="flex-1 resize-none rounded-lg border border-line bg-white px-3 py-2 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          style={{ minHeight: '2.5rem', maxHeight: '7rem' }}
        />
        <Button
          type="button"
          size="sm"
          onClick={handleSend}
          disabled={!input.trim() || sending}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

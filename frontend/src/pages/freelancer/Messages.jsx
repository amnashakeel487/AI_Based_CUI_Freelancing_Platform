import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  ArrowLeft, Briefcase, Check, CheckCheck, MessageSquare,
  Search, Send, X,
} from 'lucide-react'
import { Avatar, ErrorState, LoadingState, cn } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { supabase } from '../../lib/supabase'
import {
  getConversations, getMessages, markConversationRead, sendMessage,
} from '../../services/messagesService'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(isoStr) {
  if (!isoStr) return ''
  const diff = Date.now() - new Date(isoStr).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m`
  if (hours < 24) return `${hours}h`
  if (days < 7) return `${days}d`
  return new Date(isoStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function msgTime(isoStr) {
  if (!isoStr) return ''
  return new Date(isoStr).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function dateLabel(isoStr) {
  if (!isoStr) return ''
  const d = new Date(isoStr)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfMsg = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diffDays = Math.round((startOfToday - startOfMsg) / 86400000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// ─── Conversation List Item ───────────────────────────────────────────────────

function ConversationItem({ conv, isActive, onClick }) {
  const hasUnread = (conv.unread_count || 0) > 0
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full text-left px-4 py-3.5 border-b border-line/60 transition-colors hover:bg-page',
        isActive && 'bg-brand-pale/70 border-l-4 border-l-brand'
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={conv.other_party_name} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-baseline gap-2">
            <p className={cn('truncate text-sm text-navy', hasUnread ? 'font-bold' : 'font-semibold')}>
              {conv.other_party_name}
            </p>
            <span className={cn('text-[11px] shrink-0', hasUnread ? 'font-semibold text-brand' : 'text-muted')}>
              {relativeTime(conv.last_message_at)}
            </span>
          </div>
          {conv.project_title && (
            <p className="text-xs text-brand flex items-center gap-1 mt-0.5 truncate">
              <Briefcase className="h-3 w-3 shrink-0" />
              <span className="truncate">{conv.project_title}</span>
            </p>
          )}
          <div className="flex items-center justify-between gap-2 mt-1">
            <p className={cn('text-xs truncate', hasUnread ? 'font-semibold text-navy' : 'text-muted')}>
              {conv.last_message || 'No messages yet'}
            </p>
            {hasUnread && (
              <span
                aria-label={`${conv.unread_count} unread messages`}
                className="bg-brand text-white text-[11px] font-bold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center shrink-0"
              >
                {conv.unread_count > 99 ? '99+' : conv.unread_count}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ message }) {
  const isOwn = message.is_mine

  return (
    <div className={cn('flex mb-3', isOwn ? 'justify-end' : 'justify-start')}>
      <div className={cn(
        'max-w-[75%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm',
        isOwn
          ? 'bg-brand text-white rounded-br-md'
          : 'bg-white text-navy rounded-bl-md border border-line'
      )}>
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.body}</p>
        <div className={cn(
          'flex items-center justify-end gap-1 text-[10px] mt-1',
          isOwn ? 'text-white/75' : 'text-muted'
        )}>
          <span>{msgTime(message.created_at)}</span>
          {isOwn && (
            message.read_at
              ? <CheckCheck className="h-3.5 w-3.5 text-white" aria-label="Read" />
              : <Check className="h-3.5 w-3.5 text-white/75" aria-label="Sent" />
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Messages() {
  const location = useLocation()
  const { user } = useAuth()
  const myId = user?.id

  const [convs, setConvs] = useState([])
  const [selectedConvId, setSelectedConvId] = useState(null)
  const [messages, setMessages] = useState([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [msgSearchOpen, setMsgSearchOpen] = useState(false)
  const [msgSearch, setMsgSearch] = useState('')
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(null)

  const messagesEndRef = useRef(null)
  const activeConvIdRef = useRef(null)
  activeConvIdRef.current = selectedConvId

  const { data: fetchedConvs, loading: convsLoading, error: convsError, reload: reloadConvs } = useAsync(getConversations)

  // Sync fetched conversations into mutable local state
  useEffect(() => {
    if (!Array.isArray(fetchedConvs)) return
    setConvs(
      fetchedConvs.map(c =>
        c.id === activeConvIdRef.current ? { ...c, unread_count: 0 } : c
      )
    )
  }, [fetchedConvs])

  const selectedConv = useMemo(
    () => convs.find(c => c.id === selectedConvId) || null,
    [convs, selectedConvId]
  )

  const totalUnread = useMemo(
    () => convs.reduce((sum, c) => sum + (c.unread_count || 0), 0),
    [convs]
  )

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  // Open a conversation: load messages + mark incoming unread messages as read
  const openConversation = useCallback(async (conv) => {
    if (!conv?.id) return
    const convId = conv.id
    setSelectedConvId(convId)
    setMsgSearch('')
    setMsgSearchOpen(false)
    setSendError(null)
    setMessagesLoading(true)

    // Optimistically clear unread badge for this conversation
    setConvs(prev => prev.map(c => c.id === convId ? { ...c, unread_count: 0 } : c))

    try {
      const [msgs] = await Promise.all([
        getMessages(convId),
        markConversationRead(convId).catch(() => {}),
      ])
      window.dispatchEvent(new CustomEvent('cui:unread-updated'))
      if (activeConvIdRef.current !== convId) return
      setMessages(Array.isArray(msgs) ? msgs : [])
      setConvs(prev => prev.map(c => c.id === convId ? { ...c, unread_count: 0 } : c))
      setTimeout(() => scrollToBottom(), 80)
    } catch {
      if (activeConvIdRef.current === convId) setMessages([])
    } finally {
      if (activeConvIdRef.current === convId) setMessagesLoading(false)
    }
  }, [scrollToBottom])

  // Auto-select conversation when navigated from a project's "Message Client" button
  useEffect(() => {
    const targetId = location.state?.conversationId
    if (!targetId || convs.length === 0) return
    const match = convs.find(c => c.id === targetId)
    if (match && activeConvIdRef.current !== match.id) {
      openConversation(match)
    }
  }, [location.state?.conversationId, convs, openConversation])

  // Single Supabase Realtime subscription per user for messages & new conversations
  useEffect(() => {
    if (!myId) return

    const channel = supabase
      .channel(`messaging-sync:${myId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const row = payload.new
          if (!row?.conversation_id) return
          const isMine = row.sender_id === myId
          const isOpen = row.conversation_id === activeConvIdRef.current

          if (isOpen) {
            setMessages(prev => {
              if (prev.some(m => m.id === row.id)) return prev
              const nextMsg = { ...row, is_mine: isMine }
              return [...prev, nextMsg]
            })
            setTimeout(() => scrollToBottom(), 60)

            // Mark incoming message as read immediately since conversation is open
            if (!isMine) {
              markConversationRead(row.conversation_id)
                .then(() => window.dispatchEvent(new CustomEvent('cui:unread-updated')))
                .catch(() => {})
            }
          }

          setConvs(prev => {
            const idx = prev.findIndex(c => c.id === row.conversation_id)
            if (idx === -1) {
              reloadConvs()
              return prev
            }
            const existing = prev[idx]
            const updated = {
              ...existing,
              last_message: row.body,
              last_message_at: row.created_at,
              unread_count: (isOpen || isMine)
                ? 0
                : (existing.unread_count || 0) + 1,
            }
            return [updated, ...prev.slice(0, idx), ...prev.slice(idx + 1)]
          })
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        (payload) => {
          const row = payload.new
          if (!row?.id) return
          if (row.conversation_id === activeConvIdRef.current) {
            setMessages(prev =>
              prev.map(m => m.id === row.id ? { ...m, read_at: row.read_at } : m)
            )
          }
          // If read from another session/device, reconcile unread count
          if (row.sender_id !== myId && row.read_at) {
            reloadConvs()
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'conversations' },
        (payload) => {
          const row = payload.new
          if (row?.client_id === myId || row?.freelancer_id === myId) {
            reloadConvs()
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [myId, reloadConvs, scrollToBottom])

  // Filter conversations by search
  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return convs
    return convs.filter(conv =>
      conv.other_party_name?.toLowerCase().includes(q) ||
      conv.project_title?.toLowerCase().includes(q)
    )
  }, [convs, searchQuery])

  // Filter messages inside active conversation
  const visibleMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase()
    if (!q) return messages
    return messages.filter(m => m.body?.toLowerCase().includes(q))
  }, [messages, msgSearch])

  // Send message
  const handleSend = useCallback(async () => {
    if (!messageText.trim() || !selectedConv || sending) return

    const body = messageText.trim()
    setMessageText('')
    setSendError(null)
    setSending(true)

    const tempId = `temp-${Date.now()}`
    const nowIso = new Date().toISOString()
    const optimisticMsg = {
      id: tempId,
      conversation_id: selectedConv.id,
      sender_id: myId,
      body,
      is_mine: true,
      created_at: nowIso,
      read_at: null,
    }

    setMessages(prev => [...prev, optimisticMsg])
    setConvs(prev => prev.map(c =>
      c.id === selectedConv.id
        ? { ...c, last_message: body, last_message_at: nowIso, unread_count: 0 }
        : c
    ))
    setTimeout(() => scrollToBottom(), 50)

    try {
      const sent = await sendMessage(selectedConv.id, body)
      if (sent?.id) {
        setMessages(prev => {
          const withoutDup = prev.filter(m => m.id !== sent.id)
          return withoutDup.map(m => m.id === tempId ? { ...sent, is_mine: true } : m)
        })
      }
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== tempId))
      setSendError(err.message || 'Failed to send message.')
    } finally {
      setSending(false)
    }
  }, [messageText, selectedConv, sending, myId, scrollToBottom])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (convsLoading && convs.length === 0) {
    return (
      <div className="flex h-[calc(100vh-180px)] items-center justify-center">
        <LoadingState label="Loading conversations..." />
      </div>
    )
  }

  if (convsError && convs.length === 0) {
    return (
      <ErrorState
        title="Could not load messages"
        text={convsError.message || 'Check your connection and try again.'}
        onRetry={reloadConvs}
      />
    )
  }

  return (
    <div className="h-[calc(100vh-120px)] flex bg-page rounded-xl overflow-hidden border border-line shadow-card">

      {/* ═══ LEFT SIDEBAR - Conversations List ═══ */}
      <div className={cn(
        'w-full md:w-80 bg-white border-r border-line flex-col shrink-0',
        selectedConv ? 'hidden md:flex' : 'flex'
      )}>
        {/* Search Header */}
        <div className="p-4 border-b border-line bg-white">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-extrabold text-navy">Messages</h2>
            {totalUnread > 0 && (
              <span className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-bold text-brand">
                {totalUnread} unread
              </span>
            )}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 border border-line bg-page rounded-lg text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear conversation search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Conversations List - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <MessageSquare className="h-10 w-10 text-muted/40 mb-3" />
              <p className="text-sm font-semibold text-navy">
                {searchQuery ? 'No matching conversations' : 'No conversations yet'}
              </p>
              <p className="text-xs text-muted mt-1">
                {searchQuery ? 'Try another name or project title.' : 'Start a conversation from a project.'}
              </p>
            </div>
          ) : (
            filteredConversations.map(conv => (
              <ConversationItem
                key={conv.id}
                conv={conv}
                isActive={selectedConv?.id === conv.id}
                onClick={() => openConversation(conv)}
              />
            ))
          )}
        </div>
      </div>

      {/* ═══ RIGHT SIDE - Chat Area ═══ */}
      <div className={cn(
        'flex-1 flex-col bg-page min-w-0',
        selectedConv ? 'flex' : 'hidden md:flex'
      )}>
        {selectedConv ? (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b border-line px-4 sm:px-6 py-3.5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedConvId(null)}
                aria-label="Back to conversations"
                className="md:hidden p-2 hover:bg-brand-pale rounded-lg text-navy transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <Avatar name={selectedConv.other_party_name} size="md" />
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-navy truncate">{selectedConv.other_party_name}</h3>
                {selectedConv.project_title && (
                  <p className="text-xs text-brand flex items-center gap-1 truncate">
                    <Briefcase className="h-3 w-3 shrink-0" />
                    <span className="truncate">{selectedConv.project_title}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => { setMsgSearchOpen(o => !o); setMsgSearch('') }}
                aria-label="Search messages in conversation"
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  msgSearchOpen ? 'bg-brand-pale text-brand' : 'text-muted hover:bg-brand-pale hover:text-navy'
                )}
              >
                <Search className="h-4 w-4" />
              </button>
            </div>

            {msgSearchOpen && (
              <div className="bg-white border-b border-line px-4 sm:px-6 py-2.5 flex items-center gap-2">
                <Search className="h-4 w-4 text-muted shrink-0" />
                <input
                  type="text"
                  value={msgSearch}
                  onChange={(e) => setMsgSearch(e.target.value)}
                  placeholder="Search in this conversation..."
                  autoFocus
                  className="flex-1 text-sm text-navy bg-transparent outline-none"
                />
                {msgSearch && (
                  <button type="button" onClick={() => setMsgSearch('')} className="text-xs text-muted hover:text-navy">
                    Clear
                  </button>
                )}
              </div>
            )}

            {/* Messages Area - Scrollable */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
              {messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <LoadingState label="Loading messages..." />
                </div>
              ) : visibleMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <MessageSquare className="h-12 w-12 text-muted/40 mb-3" />
                  <p className="text-navy font-semibold">
                    {msgSearch ? 'No matching messages' : 'No messages yet'}
                  </p>
                  <p className="text-sm text-muted mt-1">
                    {msgSearch ? 'Try another search term.' : 'Send a message to start the conversation!'}
                  </p>
                </div>
              ) : (
                <>
                  {visibleMessages.map((msg, idx) => {
                    const prev = visibleMessages[idx - 1]
                    const label = dateLabel(msg.created_at)
                    const showDate = !prev || dateLabel(prev.created_at) !== label
                    return (
                      <div key={msg.id}>
                        {showDate && label && (
                          <div className="my-4 flex justify-center">
                            <span className="rounded-full bg-white border border-line px-3 py-0.5 text-[11px] font-semibold text-muted shadow-xs">
                              {label}
                            </span>
                          </div>
                        )}
                        <MessageBubble message={msg} />
                      </div>
                    )
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-line px-4 sm:px-6 py-3.5">
              {sendError && (
                <p role="alert" className="mb-2 text-xs text-bad">{sendError}</p>
              )}
              <div className="flex items-end gap-3">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
                  rows={1}
                  className="flex-1 resize-none border border-line bg-page rounded-xl px-4 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand focus:bg-white max-h-32"
                  style={{ minHeight: '44px' }}
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!messageText.trim() || sending}
                  aria-label="Send message"
                  className={cn(
                    'p-3 rounded-xl transition-colors',
                    messageText.trim() && !sending
                      ? 'bg-brand text-white hover:bg-brand-dark'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  )}
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
            </div>
          </>
        ) : (
          /* No Conversation Selected */
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-pale text-brand mb-4">
              <MessageSquare className="h-8 w-8" />
            </span>
            <h3 className="text-lg font-bold text-navy mb-1">Select a conversation</h3>
            <p className="text-sm text-muted max-w-xs">
              Choose a conversation from the sidebar to read messages and reply.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Search, Send, ArrowLeft, Briefcase, Circle } from 'lucide-react'
import { Avatar, LoadingState, cn } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getConversations, getMessages, sendMessage } from '../../services/messagesService'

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

// ─── Conversation List Item ───────────────────────────────────────────────────

function ConversationItem({ conv, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-4 py-3 border-b border-gray-100 transition-colors hover:bg-gray-50',
        isActive && 'bg-brand-pale border-l-4 border-brand'
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={conv.other_party_name} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-baseline gap-2">
            <p className="font-semibold text-navy truncate">{conv.other_party_name}</p>
            <span className="text-xs text-muted shrink-0">{relativeTime(conv.last_message_at)}</span>
          </div>
          {conv.project_title && (
            <p className="text-xs text-brand flex items-center gap-1 mt-0.5">
              <Briefcase className="h-3 w-3" />
              {conv.project_title}
            </p>
          )}
          <p className="text-sm text-muted truncate mt-1">{conv.last_message || 'No messages yet'}</p>
        </div>
        {conv.unread_count > 0 && (
          <div className="bg-brand text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center shrink-0">
            {conv.unread_count}
          </div>
        )}
      </div>
    </button>
  )
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ message }) {
  const isOwn = message.is_mine
  
  return (
    <div className={cn('flex mb-4', isOwn ? 'justify-end' : 'justify-start')}>
      <div className={cn(
        'max-w-[70%] rounded-2xl px-4 py-2 shadow-sm',
        isOwn 
          ? 'bg-brand text-white rounded-br-md' 
          : 'bg-white text-navy rounded-bl-md border border-gray-200'
      )}>
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.body}</p>
        <p className={cn('text-[10px] mt-1 text-right', isOwn ? 'text-white/70' : 'text-gray-500')}>
          {msgTime(message.created_at)}
        </p>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Messages() {
  const location = useLocation()
  const [selectedConv, setSelectedConv] = useState(null)
  const [messages, setMessages] = useState([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef(null)
  const chatContainerRef = useRef(null)

  // Load conversations
  const { data: conversations, loading: convsLoading } = useAsync(getConversations)

  // Auto-select conversation when navigated from a project's "Message Client" button
  useEffect(() => {
    const targetId = location.state?.conversationId
    if (!targetId || !Array.isArray(conversations)) return
    const match = conversations.find(c => c.id === targetId)
    if (match) setSelectedConv(match)
  }, [location.state?.conversationId, conversations])

  // Filter conversations by search
  const filteredConversations = conversations?.filter(conv =>
    conv.other_party_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.project_title?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || []

  // Load messages when conversation is selected
  useEffect(() => {
    if (!selectedConv) return

    setMessagesLoading(true)
    getMessages(selectedConv.id)
      .then(msgs => {
        setMessages(msgs || [])
        setTimeout(() => scrollToBottom(), 100)
      })
      .catch(() => setMessages([]))
      .finally(() => setMessagesLoading(false))
  }, [selectedConv])

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Send message
  const handleSend = useCallback(async () => {
    if (!messageText.trim() || !selectedConv || sending) return

    const body = messageText.trim()
    setMessageText('')
    setSending(true)

    // Optimistic update
    const tempId = `temp-${Date.now()}`
    const optimisticMsg = {
      id: tempId,
      body,
      is_mine: true,
      created_at: new Date().toISOString(),
    }

    setMessages(prev => [...prev, optimisticMsg])
    setTimeout(() => scrollToBottom(), 50)

    try {
      const sent = await sendMessage(selectedConv.id, body)
      
      // Replace temp message with real one
      if (sent?.id) {
        setMessages(prev =>
          prev.map(m => m.id === tempId ? { ...sent, is_mine: true } : m)
        )
      }
    } catch (err) {
      console.error('Failed to send:', err)
    } finally {
      setSending(false)
    }
  }, [messageText, selectedConv, sending])

  // Handle Enter key
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (convsLoading) {
    return (
      <div className="flex h-[calc(100vh-180px)] items-center justify-center">
        <LoadingState label="Loading conversations..." />
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-120px)] flex bg-gray-50 rounded-xl overflow-hidden border border-gray-200 shadow-lg">
      
      {/* ═══ LEFT SIDEBAR - Conversations List ═══ */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Search Header */}
        <div className="p-4 border-b border-gray-200 bg-white">
          <h2 className="text-xl font-bold text-navy mb-3">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            />
          </div>
        </div>

        {/* Conversations List - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <Circle className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-600">No conversations yet</p>
              <p className="text-xs text-gray-500 mt-1">Start a conversation from a project</p>
            </div>
          ) : (
            filteredConversations.map(conv => (
              <ConversationItem
                key={conv.id}
                conv={conv}
                isActive={selectedConv?.id === conv.id}
                onClick={() => setSelectedConv(conv)}
              />
            ))
          )}
        </div>
      </div>

      {/* ═══ RIGHT SIDE - Chat Area ═══ */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {selectedConv ? (
          <>
            {/* Chat Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
              <button
                onClick={() => setSelectedConv(null)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <Avatar name={selectedConv.other_party_name} size="md" />
              <div className="flex-1">
                <h3 className="font-bold text-navy">{selectedConv.other_party_name}</h3>
                {selectedConv.project_title && (
                  <p className="text-xs text-brand flex items-center gap-1">
                    <Briefcase className="h-3 w-3" />
                    {selectedConv.project_title}
                  </p>
                )}
              </div>
            </div>

            {/* Messages Area - Scrollable */}
            <div 
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto px-6 py-4 space-y-1"
            >
              {messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <LoadingState label="Loading messages..." />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <Circle className="h-16 w-16 text-gray-300 mb-4" />
                  <p className="text-gray-600 font-semibold">No messages yet</p>
                  <p className="text-sm text-gray-500 mt-1">Start the conversation!</p>
                </div>
              ) : (
                <>
                  {messages.map((msg) => (
                    <MessageBubble key={msg.id} message={msg} />
                  ))}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Message Input */}
            <div className="bg-white border-t border-gray-200 px-6 py-4">
              <div className="flex items-end gap-3">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
                  rows={1}
                  className="flex-1 resize-none border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand max-h-32"
                  style={{ minHeight: '44px' }}
                />
                <button
                  onClick={handleSend}
                  disabled={!messageText.trim() || sending}
                  className={cn(
                    'p-3 rounded-lg transition-colors',
                    messageText.trim() && !sending
                      ? 'bg-brand text-white hover:bg-brand/90'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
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
            <Circle className="h-20 w-20 text-gray-300 mb-4" />
            <h3 className="text-lg font-bold text-gray-700 mb-2">Select a conversation</h3>
            <p className="text-sm text-gray-500">Choose a conversation from the sidebar to start messaging</p>
          </div>
        )}
      </div>
    </div>
  )
}

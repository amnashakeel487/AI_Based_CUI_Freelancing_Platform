/**
 * Client Notifications — /client/notifications
 *
 * Uses the shared backend notification endpoints (now fixed to accept any
 * authenticated user, not just approved freelancers):
 *   GET  /notifications/            — list notifications for user.user_id
 *   POST /notifications/read-all    — mark all read
 *   POST /notifications/{id}/read   — mark one read
 *
 * Navigation links map notification types to real client routes.
 * Realtime subscription mirrors the freelancer page pattern.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle, Bell, BellOff, Briefcase, CheckCircle2,
  CreditCard, FileText, MessageSquare, Settings, Sparkles,
  Star, Trash2, X, XCircle,
} from 'lucide-react'
import {
  Button, Card, ConfirmDialog, Modal, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../services/notificationsService'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Link } from 'react-router-dom'

// ── notification type → client route mapping ──────────────────────────────────

function linkForNotification(n) {
  const type = (n.type || '').toLowerCase()
  if (type === 'new_proposal' || type === 'proposal')
    return { to: '/client/proposals',     label: 'View Proposals' }
  if (type === 'submission')
    return { to: '/client/projects',      label: 'Open Projects' }
  if (type === 'submission_review')
    return { to: '/client/projects',      label: 'View Project' }
  if (type === 'new_message' || type === 'message')
    return { to: '/client/messages',      label: 'Open Messages' }
  if (type === 'payment' || type === 'transaction')
    return { to: '/client/payments',      label: 'View Payments' }
  if (type === 'review')
    return { to: '/client/reviews',       label: 'View Reviews' }
  if (type === 'dispute')
    return { to: '/client/projects',      label: 'View Projects' }
  return null
}

// ── icon config (matches type strings created by backend) ────────────────────

const ICON_CFG = {
  new_proposal:     { Icon: FileText,     bg: 'bg-brand-pale', text: 'text-brand' },
  proposal:         { Icon: FileText,     bg: 'bg-brand-pale', text: 'text-brand' },
  submission:       { Icon: Briefcase,    bg: 'bg-amber-50',   text: 'text-amber-600' },
  submission_review:{ Icon: CheckCircle2, bg: 'bg-emerald-50', text: 'text-ok' },
  new_message:      { Icon: MessageSquare,bg: 'bg-brand-pale', text: 'text-brand' },
  message:          { Icon: MessageSquare,bg: 'bg-brand-pale', text: 'text-brand' },
  payment:          { Icon: CreditCard,   bg: 'bg-emerald-50', text: 'text-ok' },
  transaction:      { Icon: CreditCard,   bg: 'bg-emerald-50', text: 'text-ok' },
  review:           { Icon: Star,         bg: 'bg-amber-50',   text: 'text-amber-600' },
  dispute:          { Icon: AlertCircle,  bg: 'bg-red-50',     text: 'text-bad' },
}
const DEFAULT_ICON = { Icon: Bell, bg: 'bg-slate-100', text: 'text-muted' }

function NotifIcon({ type }) {
  const cfg = ICON_CFG[(type || '').toLowerCase()] ?? DEFAULT_ICON
  const { Icon, bg, text } = cfg
  return (
    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', bg)}>
      <Icon className={cn('h-4 w-4', text)} />
    </span>
  )
}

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

function typeLabel(type) {
  return {
    new_proposal:      'Proposal',
    proposal:          'Proposal',
    submission:        'Submission',
    submission_review: 'Review',
    new_message:       'Message',
    message:           'Message',
    payment:           'Payment',
    transaction:       'Payment',
    review:            'Review',
    dispute:           'Dispute',
  }[(type || '').toLowerCase()] ?? 'Notification'
}

// ── Page ───────────────────────────────────────────────────────────────────────

const READ_FILTERS = ['All', 'Unread', 'Read']

export default function ClientNotifications() {
  const toast = useToast()
  const { user } = useAuth()

  const { data: serverItems, loading, reload } = useAsync(getNotifications)
  const [items,       setItems]       = useState(null)
  const [readFilter,  setReadFilter]  = useState('All')
  const [prefOpen,    setPrefOpen]    = useState(false)
  const [clearOpen,   setClearOpen]   = useState(false)

  // Merge server data into local state
  const all = items ?? (serverItems ?? [])
  const unreadCount = all.filter(n => !n.read).length

  // Supabase Realtime — receive new notifications live
  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`client-notifs-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setItems(prev => [payload.new, ...(prev ?? all)])
        }
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const shown = useMemo(() => {
    if (readFilter === 'Unread') return all.filter(n => !n.read)
    if (readFilter === 'Read')   return all.filter(n =>  n.read)
    return all
  }, [all, readFilter])

  const markOne = useCallback(async (id) => {
    setItems(prev => (prev ?? all).map(n => n.id === id ? { ...n, read: true } : n))
    try { await markNotificationRead(id) } catch { /* non-blocking */ }
  }, [all])

  const markAll = async () => {
    setItems(prev => (prev ?? all).map(n => ({ ...n, read: true })))
    try { await markAllNotificationsRead() } catch { /* non-blocking */ }
    toast('All notifications marked as read.')
  }

  const deleteOne = id => setItems(prev => (prev ?? all).filter(n => n.id !== id))

  const clearAll = () => { setItems([]); setClearOpen(false); toast('Notifications cleared.') }

  if (loading && !serverItems) return (
    <div className="animate-rise space-y-5">
      <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0,1,2].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="space-y-3">
        {[0,1,2,3,4].map(i => <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  return (
    <div className="animate-rise space-y-5">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Notifications</h1>
          <p className="mt-1 text-sm text-muted">
            Stay updated on proposals, messages, submissions, and project activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <span className="rounded-full border border-brand/30 bg-brand-pale px-3 py-1 text-xs font-bold text-brand">
              {unreadCount} unread
            </span>
          )}
          <Button variant="outline" size="sm" onClick={markAll} disabled={unreadCount === 0}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark all read
          </Button>
          <Button variant="outline" size="sm" onClick={() => setClearOpen(true)} disabled={all.length === 0}>
            <BellOff className="h-3.5 w-3.5" /> Clear all
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Total',   value: all.length,                     active: readFilter === 'All',    onClick: () => setReadFilter('All')    },
          { label: 'Unread',  value: unreadCount,                    active: readFilter === 'Unread', onClick: () => setReadFilter('Unread') },
          { label: 'Read',    value: all.length - unreadCount,       active: readFilter === 'Read',   onClick: () => setReadFilter('Read')   },
        ].map(s => (
          <button
            key={s.label}
            onClick={s.onClick}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-4 text-left transition-all hover:shadow-md',
              s.active ? 'border-brand bg-brand text-white' : 'border-line bg-white text-navy hover:border-brand/40',
            )}
          >
            <span className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg',
              s.active ? 'bg-white/20' : 'bg-brand-pale text-brand',
            )}>
              <Bell className={cn('h-4 w-4', s.active && 'text-white')} />
            </span>
            <div>
              <p className={cn('text-xs font-semibold', s.active ? 'opacity-80' : 'text-muted')}>{s.label}</p>
              <p className="text-2xl font-extrabold leading-tight">{s.value}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 border-b border-line">
        {READ_FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setReadFilter(f)}
            className={cn(
              'whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold transition-colors',
              readFilter === f
                ? 'border-brand text-brand'
                : 'border-transparent text-muted hover:text-navy',
            )}
          >
            {f}
            {f === 'Unread' && unreadCount > 0 && (
              <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[10px] text-white">{unreadCount}</span>
            )}
          </button>
        ))}
      </div>

      {/* Count line */}
      <p className="text-sm text-muted">
        <strong className="text-navy">{shown.length}</strong>{' '}
        notification{shown.length !== 1 ? 's' : ''}
      </p>

      {/* Notification list */}
      {all.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white py-14 text-center">
          <Bell className="mb-3 h-10 w-10 text-muted/40" />
          <p className="font-bold text-navy">No notifications yet</p>
          <p className="mt-1 text-sm text-muted">
            New proposals, messages, and project updates will appear here.
          </p>
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white py-10 text-center">
          <Bell className="mb-2 h-7 w-7 text-muted/40" />
          <p className="font-semibold text-navy">No {readFilter.toLowerCase()} notifications</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setReadFilter('All')}>
            Show all
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map(n => {
            const link = linkForNotification(n)
            return (
              <div
                key={n.id}
                onClick={() => { if (!n.read) markOne(n.id) }}
                className={cn(
                  'group flex items-start gap-4 rounded-xl border p-4 transition-colors',
                  !n.read
                    ? 'cursor-pointer border-brand/30 bg-brand-pale/40 hover:border-brand/50 hover:bg-brand-pale/60'
                    : 'border-line bg-white hover:bg-page',
                )}
              >
                {/* Unread dot */}
                <span className={cn(
                  'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                  n.read ? 'bg-line' : 'bg-brand',
                )} />

                <NotifIcon type={n.type} />

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className={cn('text-sm', !n.read ? 'font-bold text-navy' : 'font-semibold text-navy')}>
                        {typeLabel(n.type)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {typeLabel(n.type)} · {relativeTime(n.created_at)}
                      </p>
                    </div>

                    {/* Actions — visible on hover */}
                    <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      {!n.read && (
                        <button
                          onClick={e => { e.stopPropagation(); markOne(n.id) }}
                          className="rounded-lg p-1.5 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
                          title="Mark as read"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); deleteOne(n.id) }}
                        className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-bad transition-colors"
                        title="Dismiss"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="mt-1 text-sm text-muted leading-relaxed">{n.body}</p>

                  {link && (
                    <Link
                      to={link.to}
                      onClick={e => { e.stopPropagation(); if (!n.read) markOne(n.id) }}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      {link.label} →
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Clear all confirm */}
      <ConfirmDialog
        open={clearOpen}
        danger
        title="Clear all notifications?"
        text="All notifications will be removed from this view. This does not affect platform records."
        confirmLabel="Clear All"
        onClose={() => setClearOpen(false)}
        onConfirm={clearAll}
      />
    </div>
  )
}

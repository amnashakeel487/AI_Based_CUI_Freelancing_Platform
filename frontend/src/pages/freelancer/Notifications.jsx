import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, Bell, BellOff, Briefcase, CheckCircle2,
  CreditCard, FileText, MessageSquare, Settings, Sparkles,
  Star, Trash2, X, XCircle,
} from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, Modal, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/notificationsService'
import { supabase } from '../../lib/supabase'
import { formatDate } from '../../data/mock'

// ─── Demo notifications ────────────────────────────────────────────────────────

const DEMO_NOTIFS = [
  {
    id: 'n01', type: 'proposals', category: 'Proposals', read: false,
    title: 'Proposal Accepted!',
    body: 'Your proposal for "AI-Based Student Performance Prediction" was accepted by CS Research Lab.',
    created_at: '2026-11-21T11:30:00Z',
    link: '/freelancer/proposals',
    link_label: 'View Proposal',
    icon: 'check',
  },
  {
    id: 'n02', type: 'messages', category: 'Messages', read: false,
    title: 'New Message',
    body: 'CUI Commerce Society sent you a message: "Can you share the latest mockups?"',
    created_at: '2026-11-21T14:30:00Z',
    link: '/freelancer/messages',
    link_label: 'Open Messages',
    icon: 'message',
  },
  {
    id: 'n03', type: 'proposals', category: 'Proposals', read: false,
    title: 'Proposal Shortlisted',
    body: 'Your proposal for "University Management System" has been shortlisted. The client will respond shortly.',
    created_at: '2026-11-21T09:00:00Z',
    link: '/freelancer/proposals',
    link_label: 'View Proposal',
    icon: 'star',
  },
  {
    id: 'n04', type: 'projects', category: 'Projects', read: false,
    title: 'Milestone Deadline Approaching',
    body: 'The "Room allocation endpoints" milestone for "REST API for Hostel Management" is due in 3 days.',
    created_at: '2026-11-20T08:00:00Z',
    link: '/freelancer/active',
    link_label: 'Open Project',
    icon: 'alert',
  },
  {
    id: 'n05', type: 'payments', category: 'Payments', read: false,
    title: 'Payment Released',
    body: 'PKR 42,000 has been released for the "AI-Based Student Performance Prediction" project. Check your earnings.',
    created_at: '2026-11-20T16:00:00Z',
    link: '/freelancer/earnings',
    link_label: 'View Earnings',
    icon: 'payment',
  },
  {
    id: 'n06', type: 'proposals', category: 'Proposals', read: true,
    title: 'Proposal Viewed',
    body: 'Academic Services Office viewed your proposal for "REST API Development".',
    created_at: '2026-11-19T10:00:00Z',
    link: '/freelancer/proposals',
    link_label: 'View Proposal',
    icon: 'info',
  },
  {
    id: 'n07', type: 'projects', category: 'Projects', read: true,
    title: 'Work Under Review',
    body: 'Your submitted work for "Library Circulation Charts" is being reviewed by the client.',
    created_at: '2026-11-19T14:00:00Z',
    link: '/freelancer/active',
    link_label: 'Open Workspace',
    icon: 'briefcase',
  },
  {
    id: 'n08', type: 'reviews', category: 'Reviews', read: true,
    title: 'New Review Received',
    body: 'University Library gave you a 5-star review: "Excellent work, delivered on time and very professional."',
    created_at: '2026-11-18T12:00:00Z',
    link: '/freelancer/reviews',
    link_label: 'View Review',
    icon: 'star',
  },
  {
    id: 'n09', type: 'proposals', category: 'Proposals', read: true,
    title: 'Proposal Rejected',
    body: 'Your proposal for "Responsive UI/UX Website Design" was not selected. Consider applying to similar projects.',
    created_at: '2026-11-17T09:30:00Z',
    link: '/freelancer/projects',
    link_label: 'Browse Projects',
    icon: 'reject',
  },
  {
    id: 'n10', type: 'projects', category: 'Projects', read: true,
    title: 'Project Completed',
    body: 'The "Campus Map Redesign" project has been marked as completed. Great work!',
    created_at: '2026-11-16T17:00:00Z',
    link: '/freelancer/active',
    link_label: 'View Project',
    icon: 'check',
  },
  {
    id: 'n11', type: 'payments', category: 'Payments', read: true,
    title: 'Milestone Payment Approved',
    body: 'PKR 15,000 milestone payment for "Database Management System" has been approved.',
    created_at: '2026-11-15T11:00:00Z',
    link: '/freelancer/transactions',
    link_label: 'View Transactions',
    icon: 'payment',
  },
  {
    id: 'n12', type: 'system', category: 'System', read: true,
    title: 'Complete Your Profile',
    body: 'Your profile is 78% complete. Add your GitHub link and portfolio projects to improve your recommendations.',
    created_at: '2026-11-14T08:00:00Z',
    link: '/freelancer/profile/edit',
    link_label: 'Complete Profile',
    icon: 'system',
  },
  {
    id: 'n13', type: 'projects', category: 'Projects', read: true,
    title: 'Client Requested Revisions',
    body: 'CUI Commerce Society has requested minor revisions on the submitted e-commerce mockups.',
    created_at: '2026-11-13T13:00:00Z',
    link: '/freelancer/active',
    link_label: 'Open Workspace',
    icon: 'alert',
  },
  {
    id: 'n14', type: 'system', category: 'System', read: true,
    title: 'Platform Update',
    body: 'New AI recommendation features are now available. Update your skills to get better project matches.',
    created_at: '2026-11-12T09:00:00Z',
    link: '/freelancer/recommendations',
    link_label: 'View Recommendations',
    icon: 'system',
  },
]

const CATEGORIES = ['All Activity', 'Proposals', 'Projects', 'Messages', 'Payments', 'Reviews', 'System']
const READ_FILTERS = ['All', 'Unread', 'Read']

// ─── icon config ───────────────────────────────────────────────────────────────

const ICON_CFG = {
  check:    { Icon: CheckCircle2, bg: 'bg-emerald-50',  text: 'text-ok' },
  message:  { Icon: MessageSquare,bg: 'bg-brand-pale',  text: 'text-brand' },
  star:     { Icon: Star,          bg: 'bg-amber-50',   text: 'text-warn' },
  alert:    { Icon: AlertCircle,   bg: 'bg-amber-50',   text: 'text-warn' },
  payment:  { Icon: CreditCard,    bg: 'bg-emerald-50', text: 'text-ok' },
  info:     { Icon: FileText,      bg: 'bg-brand-pale', text: 'text-brand' },
  briefcase:{ Icon: Briefcase,     bg: 'bg-brand-pale', text: 'text-brand' },
  reject:   { Icon: XCircle,       bg: 'bg-red-50',     text: 'text-bad' },
  system:   { Icon: Sparkles,      bg: 'bg-slate-100',  text: 'text-muted' },
}

function NotifIcon({ icon }) {
  const cfg = ICON_CFG[icon] ?? ICON_CFG.info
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
  return formatDate(isoStr)
}

// ─── Preferences Modal ─────────────────────────────────────────────────────────

function PreferencesModal({ open, onClose }) {
  const [prefs, setPrefs] = useState({
    proposals: true, projects: true, messages: true,
    payments: true, reviews: true, deadlines: true,
  })
  const toggle = k => setPrefs(p => ({ ...p, [k]: !p[k] }))

  const rows = [
    { key: 'proposals', label: 'Proposal Updates', desc: 'Views, shortlists, acceptances and rejections' },
    { key: 'projects',  label: 'Project Updates',  desc: 'Milestones, revisions, completions' },
    { key: 'messages',  label: 'New Messages',      desc: 'Messages from clients' },
    { key: 'payments',  label: 'Payment Updates',   desc: 'Approvals and releases' },
    { key: 'reviews',   label: 'Reviews',            desc: 'Client feedback and ratings' },
    { key: 'deadlines', label: 'Deadline Reminders', desc: 'Upcoming milestone deadlines' },
  ]

  return (
    <Modal open={open} onClose={onClose} title="Notification Preferences"
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={() => { onClose() }}>Save Preferences</Button></>}>
      <div className="space-y-1">
        {rows.map(r => (
          <label key={r.key} className="flex cursor-pointer items-start gap-3 rounded-lg p-3 hover:bg-page transition-colors">
            <div className="flex-1">
              <p className="text-sm font-semibold text-navy">{r.label}</p>
              <p className="text-xs text-muted">{r.desc}</p>
            </div>
            <div
              onClick={() => toggle(r.key)}
              className={cn(
                'relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors',
                prefs[r.key] ? 'bg-brand' : 'bg-slate-200'
              )}
            >
              <span className={cn(
                'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform',
                prefs[r.key] ? 'translate-x-4' : 'translate-x-0.5'
              )} />
            </div>
          </label>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Demo mode — these preferences are not saved to a backend.</p>
    </Modal>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Notifications() {
  const toast = useToast()

  // Try backend; fall back to demo data
  const { data: serverItems, loading, error, reload } = useAsync(getNotifications)
  const [items,       setItems]       = useState(null)   // null = use server/demo
  const [readFilter,  setReadFilter]  = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All Activity')
  const [prefOpen,    setPrefOpen]    = useState(false)
  const [clearOpen,   setClearOpen]   = useState(false)

  const all = items ?? (serverItems?.length ? serverItems.map(n => ({
    id: n.id,
    type: n.type,
    category: n.type.charAt(0).toUpperCase() + n.type.slice(1),
    read: n.read,
    title: n.type,
    body: n.body,
    created_at: n.created_at,
    link: null,
    link_label: null,
    icon: 'info',
  })) : DEMO_NOTIFS)

  // Supabase Realtime — keep backend integration working
  useEffect(() => {
    const channel = supabase
      .channel('notifs-page')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => reload())
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [reload])

  // ── derived counts ──
  const unreadCount   = all.filter(n => !n.read).length
  const projectCount  = all.filter(n => n.category === 'Projects' || n.type === 'projects').length
  const messageCount  = all.filter(n => n.category === 'Messages' || n.type === 'messages').length

  // ── filtered list ──
  const shown = useMemo(() => {
    let list = [...all]
    if (readFilter === 'Unread') list = list.filter(n => !n.read)
    if (readFilter === 'Read')   list = list.filter(n =>  n.read)
    if (categoryFilter !== 'All Activity') {
      list = list.filter(n => n.category === categoryFilter || n.type?.toLowerCase() === categoryFilter.toLowerCase())
    }
    return list
  }, [all, readFilter, categoryFilter])

  // ── actions ──
  const markOne = async (id) => {
    setItems(all.map(n => n.id === id ? { ...n, read: true } : n))
    try { await markNotificationRead(id) } catch { /* demo OK */ }
  }

  const markAll = async () => {
    setItems(all.map(n => ({ ...n, read: true })))
    try { await markAllNotificationsRead() } catch { /* demo OK */ }
    toast('All notifications marked as read.')
  }

  const deleteOne = id => {
    setItems(all.filter(n => n.id !== id))
    toast('Notification deleted.')
  }

  const clearAll = () => {
    setItems([])
    setClearOpen(false)
    toast('All notifications cleared.')
  }

  // ── loading ──
  if (loading && !serverItems) return (
    <div className="animate-rise space-y-5">
      <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-4">
        {[0,1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="space-y-3">
        {[0,1,2,3,4].map(i => <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  return (
    <div className="animate-rise space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Notifications</h1>
          <p className="mt-1 text-sm text-muted">
            Stay updated on your proposals, projects, messages, and account activity.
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
          <Button variant="ghost" size="sm" onClick={() => setPrefOpen(true)}>
            <Settings className="h-3.5 w-3.5" /> Preferences
          </Button>
        </div>
      </div>

      {/* ── Summary cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Bell,          label: 'All Notifications', value: all.length,     active: readFilter === 'All' && categoryFilter === 'All Activity',   onClick: () => { setReadFilter('All'); setCategoryFilter('All Activity') } },
          { icon: Bell,          label: 'Unread',            value: unreadCount,    active: readFilter === 'Unread',                                        onClick: () => setReadFilter('Unread') },
          { icon: Briefcase,     label: 'Project Updates',   value: projectCount,   active: categoryFilter === 'Projects',                                  onClick: () => { setCategoryFilter('Projects'); setReadFilter('All') } },
          { icon: MessageSquare, label: 'Messages',          value: messageCount,   active: categoryFilter === 'Messages',                                  onClick: () => { setCategoryFilter('Messages'); setReadFilter('All') } },
        ].map(s => {
          const Icon = s.icon
          return (
            <button key={s.label} onClick={s.onClick}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-4 text-left transition-colors shadow-card hover:border-brand hover:bg-brand-pale/40',
                s.active ? 'border-brand bg-brand-pale' : 'border-line bg-white'
              )}>
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg', s.active ? 'bg-brand text-white' : 'bg-brand-pale text-brand')}>
                <Icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs text-muted">{s.label}</p>
                <p className="text-xl font-extrabold text-navy">{s.value}</p>
              </div>
            </button>
          )
        })}
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Read status tabs */}
        <div className="flex gap-1 border-b border-line pb-px">
          {READ_FILTERS.map(f => (
            <button key={f} onClick={() => setReadFilter(f)}
              className={cn(
                'whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold transition-colors',
                readFilter === f ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-navy'
              )}>
              {f}
              {f === 'Unread' && unreadCount > 0 && (
                <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[10px] text-white">{unreadCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* Category dropdown */}
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
          className="h-9 self-start rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none sm:self-auto">
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* ── Result count ── */}
      <p className="text-sm text-muted">
        <strong className="text-navy">{shown.length}</strong> notification{shown.length !== 1 ? 's' : ''}
      </p>

      {/* ── Notification list ── */}
      {all.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white py-14 text-center">
          <Bell className="mb-3 h-10 w-10 text-muted/40" />
          <p className="font-bold text-navy">No notifications</p>
          <p className="mt-1 text-sm text-muted">You are all caught up. New activity will appear here.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white py-10 text-center">
          <Bell className="mb-2 h-7 w-7 text-muted/40" />
          <p className="font-semibold text-navy">No matching notifications</p>
          <p className="mt-0.5 text-sm text-muted">Try a different filter combination.</p>
          <Button variant="outline" size="sm" className="mt-3"
            onClick={() => { setReadFilter('All'); setCategoryFilter('All Activity') }}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {shown.map(n => (
            <div
              key={n.id}
              onClick={() => { if (!n.read) markOne(n.id) }}
              className={cn(
                'group flex items-start gap-4 rounded-xl border p-4 transition-colors',
                !n.read
                  ? 'border-brand/30 bg-brand-pale/40 hover:border-brand/50 hover:bg-brand-pale/60 cursor-pointer'
                  : 'border-line bg-white hover:bg-page'
              )}
            >
              {/* Unread dot */}
              <span className={cn(
                'mt-1 h-2 w-2 shrink-0 rounded-full',
                n.read ? 'bg-line' : 'bg-brand'
              )} />

              {/* Icon */}
              <NotifIcon icon={n.icon} />

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className={cn('text-sm', !n.read ? 'font-bold text-navy' : 'font-semibold text-navy')}>
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{n.category} · {relativeTime(n.created_at)}</p>
                  </div>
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
                      title="Delete notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-1 text-sm text-muted leading-relaxed">{n.body}</p>

                {n.link && (
                  <Link
                    to={n.link}
                    onClick={e => { e.stopPropagation(); if (!n.read) markOne(n.id) }}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    {n.link_label} →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Demo notice ── */}
      <p className="text-center text-xs text-muted">
        Demo data — these notifications are illustrative and not from real client activity.
      </p>

      {/* ── Preferences modal ── */}
      <PreferencesModal open={prefOpen} onClose={() => setPrefOpen(false)} />

      {/* ── Clear all confirm ── */}
      <ConfirmDialog
        open={clearOpen}
        danger
        title="Clear all notifications?"
        text="All notifications will be permanently removed from this view. This cannot be undone."
        confirmLabel="Clear All"
        onClose={() => setClearOpen(false)}
        onConfirm={clearAll}
      />
    </div>
  )
}

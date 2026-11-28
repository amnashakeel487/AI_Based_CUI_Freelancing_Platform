/**
 * FindUsers — shared discovery page used by:
 *   /freelancer/find-users   (FreelancerFindUsers wrapper)
 *   /client/find-users       (ClientFindUsers wrapper)
 *
 * Props:
 *   viewerRole  'freelancer' | 'client'   — determines which tabs appear
 *               and which route to navigate to after a message action
 *
 * Tabs:
 *   All         — freelancers + clients combined
 *   Freelancers — approved/onboarded freelancers (GET /client/freelancers)
 *   Clients     — public client profiles (GET /users/clients/)
 *
 * Message flow: createDirectConversation(userId) → /{role}/messages?conv={id}
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Briefcase, ChevronRight, Clock, MapPin, MessageSquare,
  Search, Sparkles, Star, Users, X,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState, LoadingState,
  Pagination, cn, useToast,
} from '../../components/ui'
import { searchFreelancers } from '../../services/freelancerDiscoveryService'
import { getPublicClients } from '../../services/userDiscoveryService'
import { createDirectConversation } from '../../services/messagesService'
import { useAuth } from '../../context/AuthContext'

// ── Helpers ───────────────────────────────────────────────────────────────────

function Stars({ rating }) {
  const r = Math.round(rating * 2) / 2
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={cn('h-3.5 w-3.5', i <= r ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
      ))}
      {rating > 0 && <span className="ml-1 text-xs text-muted">{rating.toFixed(1)}</span>}
    </span>
  )
}

function Initials({ name = '?', url, size = 'md' }) {
  const cls = { sm: 'h-10 w-10 text-sm', md: 'h-12 w-12 text-sm' }[size]
  const init = (name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  if (url) return <img src={url} alt={name} className={cn('shrink-0 rounded-full object-cover', cls)} />
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white', cls)}>
      {init}
    </span>
  )
}

// ── User card ─────────────────────────────────────────────────────────────────

function UserCard({ item, onMessage, messagingId, profileTo }) {
  const isLoading = messagingId === item.id
  return (
    <Card className="flex flex-col gap-3 p-5 transition-shadow hover:shadow-md">
      {/* Identity */}
      <div className="flex items-start gap-3">
        <Initials name={item.full_name} url={item.avatar_url} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-bold text-navy">{item.full_name}</h3>
            <Badge tone={item._type === 'client' ? 'neutral' : 'blue'}>
              {item._type === 'client' ? 'Client' : 'Freelancer'}
            </Badge>
          </div>
          {item.headline && <p className="mt-0.5 truncate text-sm text-muted">{item.headline}</p>}
          {item.city && (
            <p className="flex items-center gap-1 text-xs text-muted mt-0.5">
              <MapPin className="h-3 w-3" />{item.city}
            </p>
          )}
        </div>
      </div>

      {/* Freelancer-specific meta */}
      {item._type === 'freelancer' && (
        <>
          {item.avg_rating > 0 && <Stars rating={item.avg_rating} />}
          {item.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.skills.slice(0, 4).map(s => (
                <span key={s.name} className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">
                  {s.name}
                </span>
              ))}
              {item.skills.length > 4 && <span className="text-xs text-muted self-center">+{item.skills.length - 4}</span>}
            </div>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {item.experience_level && <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{item.experience_level}</span>}
            {item.availability     && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{item.availability}</span>}
          </div>
        </>
      )}

      {/* Client bio preview */}
      {item._type === 'client' && item.bio && (
        <p className="line-clamp-2 text-sm text-muted">{item.bio}</p>
      )}

      {/* Actions */}
      <div className="mt-auto flex gap-2 border-t border-line pt-3">
        <Button size="sm" variant="outline" to={profileTo(item)} className="flex-1 justify-center">
          View Profile <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onMessage(item.id)}
          disabled={isLoading}
          loading={isLoading}
          aria-label={`Message ${item.full_name}`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
        </Button>
      </div>
    </Card>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'all',         label: 'All Users' },
  { id: 'freelancers', label: 'Freelancers' },
  { id: 'clients',     label: 'Clients' },
]

export default function FindUsers({ viewerRole }) {
  const navigate = useNavigate()
  const toast    = useToast()
  const { user } = useAuth()

  const messagesBase = viewerRole === 'freelancer' ? '/freelancer' : '/client'

  // ── data ─────────────────────────────────────────────────────────────────
  const [freelancers, setFreelancers] = useState([])
  const [clients,     setClients]     = useState([])
  const [flLoading,   setFlLoading]   = useState(true)
  const [clLoading,   setClLoading]   = useState(true)
  const [flError,     setFlError]     = useState(null)
  const [clError,     setClError]     = useState(null)

  // ── filter ────────────────────────────────────────────────────────────────
  const [tab,       setTab]       = useState('all')
  const [q,         setQ]         = useState('')
  const [search,    setSearch]    = useState('')

  // ── messaging ─────────────────────────────────────────────────────────────
  const [messagingId, setMessagingId] = useState(null)

  // ── load data ─────────────────────────────────────────────────────────────
  useEffect(() => {
    setFlLoading(true)
    searchFreelancers({ page_size: 50 })
      .then(res => setFreelancers(
        (res.items ?? []).map(f => ({ ...f, _type: 'freelancer' }))
      ))
      .catch(e => setFlError(e?.message))
      .finally(() => setFlLoading(false))
  }, [])

  useEffect(() => {
    setClLoading(true)
    getPublicClients({ page_size: 50 })
      .then(res => setClients(
        (res.items ?? []).map(c => ({ ...c, _type: 'client' }))
      ))
      .catch(e => setClError(e?.message))
      .finally(() => setClLoading(false))
  }, [])

  // ── combined + filtered list ──────────────────────────────────────────────
  const combined = useMemo(() => {
    let list = []
    if (tab === 'all' || tab === 'freelancers') list = [...list, ...freelancers]
    if (tab === 'all' || tab === 'clients')     list = [...list, ...clients]
    if (search.trim()) {
      const s = search.trim().toLowerCase()
      list = list.filter(u =>
        (u.full_name  || '').toLowerCase().includes(s) ||
        (u.headline   || '').toLowerCase().includes(s)
      )
    }
    return list
  }, [tab, freelancers, clients, search])

  const isLoading = (tab === 'all' || tab === 'freelancers') ? flLoading : clLoading
  const hasError  = (tab === 'freelancers' && flError) || (tab === 'clients' && clError)

  // ── handlers ─────────────────────────────────────────────────────────────
  const handleMessage = useCallback(async (targetId) => {
    if (messagingId) return
    setMessagingId(targetId)
    try {
      const conv = await createDirectConversation(targetId)
      navigate(`${messagesBase}/messages?conv=${conv.id}`)
    } catch (e) {
      toast(e?.message ?? 'Could not start conversation.', 'error')
    } finally {
      setMessagingId(null)
    }
  }, [messagingId, messagesBase, navigate, toast])

  const profileTo = useCallback((item) => {
    if (item._type === 'freelancer') {
      // Both roles navigate to the client-side freelancer profile page
      return `/client/freelancers/${item.id}`
    }
    // Client profiles — use the shared ClientPublicProfile page
    return viewerRole === 'freelancer'
      ? `/freelancer/client-profile/${item.id}`
      : `/client/profile/${item.id}`
  }, [viewerRole])

  const submitSearch = (e) => { e.preventDefault(); setSearch(q) }

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Find Users</h1>
        <p className="mt-1 text-sm text-muted">
          Discover other platform members and start a direct conversation.
        </p>
      </div>

      {/* Search + tabs */}
      <Card className="p-4 space-y-3">
        <form onSubmit={submitSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Search by name or headline…"
              className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <Button type="submit" size="sm">Search</Button>
          {search && (
            <button type="button" onClick={() => { setQ(''); setSearch('') }}
              className="flex h-10 items-center gap-1 rounded-lg border border-line px-3 text-sm text-muted hover:border-bad hover:text-bad transition-colors">
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Type tabs */}
        <div className="flex gap-1 border-b border-line">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cn(
                'whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold transition-colors',
                tab === t.id ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-navy',
              )}>
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <LoadingState label="Finding users…" />
      ) : hasError ? (
        <ErrorState title="Could not load users" text={hasError} />
      ) : combined.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          text={search ? 'No users match your search.' : 'No users are available yet.'}
          action={search && (
            <Button variant="outline" size="sm" onClick={() => { setQ(''); setSearch('') }}>Clear search</Button>
          )}
        />
      ) : (
        <>
          <p className="text-sm text-muted">{combined.length} user{combined.length !== 1 ? 's' : ''}</p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {combined.map(u => (
              <UserCard
                key={`${u._type}-${u.id}`}
                item={u}
                onMessage={handleMessage}
                messagingId={messagingId}
                profileTo={profileTo}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

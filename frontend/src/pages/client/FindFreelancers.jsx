/**
 * Find Freelancers — /client/freelancers
 *
 * Discovers approved freelancers using real backend data.
 * API: GET /api/v1/client/freelancers  (any authenticated user)
 *
 * Filters: free-text search (name / headline), skill, experience level,
 *          availability substring, sort (newest / highest-rated).
 * No invented statistics — all displayed data comes from the API response.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Briefcase, ChevronRight, Clock, MapPin, MessageSquare, Search,
  Sparkles, Star, Users, Wrench, X,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState, LoadingState,
  Pagination, cn, useToast,
} from '../../components/ui'
import { searchFreelancers } from '../../services/freelancerDiscoveryService'
import { createDirectConversation } from '../../services/messagesService'
import { useAuth } from '../../context/AuthContext'
import { clearApiCache } from '../../services/api'

// ── constants ─────────────────────────────────────────────────────────────────

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced']

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest members' },
  { value: 'rating', label: 'Highest rated' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

function Stars({ rating }) {
  const r = Math.round(rating * 2) / 2    // round to nearest 0.5
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i}
          className={cn('h-3.5 w-3.5', i <= r ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
      ))}
      <span className="ml-1 text-xs font-semibold text-muted">{rating > 0 ? rating.toFixed(1) : 'No rating'}</span>
    </span>
  )
}

function Avatar({ name = '?', url, size = 'md' }) {
  const cls = {
    sm: 'h-10 w-10 text-sm',
    md: 'h-14 w-14 text-base',
    lg: 'h-20 w-20 text-xl',
  }[size]
  const initials = (name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  if (url) {
    return <img src={url} alt={name} className={cn('shrink-0 rounded-full object-cover', cls)} />
  }
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white', cls)}>
      {initials}
    </span>
  )
}

// ── Freelancer card ────────────────────────────────────────────────────────────

function FreelancerCard({ freelancer, onMessage, messaging }) {
  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      {/* Identity */}
      <div className="flex items-start gap-3">
        <Avatar name={freelancer.full_name} url={freelancer.avatar_url} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-navy">{freelancer.full_name}</h3>
          {freelancer.headline && (
            <p className="truncate text-sm text-muted">{freelancer.headline}</p>
          )}
          {freelancer.city && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin className="h-3 w-3" />{freelancer.city}
            </p>
          )}
        </div>
      </div>

      {/* Rating */}
      <Stars rating={freelancer.avg_rating} />

      {/* Bio */}
      {freelancer.bio && (
        <p className="line-clamp-2 text-sm text-muted">{freelancer.bio}</p>
      )}

      {/* Meta row */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {freelancer.experience_level && (
          <span className="flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5" />{freelancer.experience_level}
          </span>
        )}
        {freelancer.availability && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />{freelancer.availability}
          </span>
        )}
        {freelancer.budget_pref && (
          <span className="flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />{freelancer.budget_pref}
          </span>
        )}
      </div>

      {/* Skills */}
      {freelancer.skills?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {freelancer.skills.slice(0, 5).map(s => (
            <span key={s.name}
              className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">
              {s.name}
            </span>
          ))}
          {freelancer.skills.length > 5 && (
            <span className="text-xs text-muted self-center">+{freelancer.skills.length - 5}</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="mt-auto border-t border-line pt-3 flex gap-2">
        <Button size="sm" variant="outline" to={`/client/freelancers/${freelancer.id}`}
          className="flex-1 justify-center">
          View Profile <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onMessage(freelancer.id)}
          disabled={messaging === freelancer.id}
          loading={messaging === freelancer.id}
          aria-label={`Message ${freelancer.full_name}`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
        </Button>
      </div>
    </Card>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function FindFreelancers() {
  const navigate = useNavigate()
  const toast    = useToast()
  const { user } = useAuth()

  // ── data ─────────────────────────────────────────────────────────────────
  const [freelancers, setFreelancers] = useState(null)
  const [total, setTotal]             = useState(0)
  const [pages, setPages]             = useState(1)
  const [loading, setLoading]         = useState(true)
  const [apiError, setApiError]       = useState(null)
  // Track which freelancer ID is currently being messaged (null = none)
  const [messaging, setMessaging]     = useState(null)

  // ── filter state ──────────────────────────────────────────────────────────
  const [q,          setQ]          = useState('')
  const [search,     setSearch]     = useState('')     // committed
  const [skillQ,     setSkillQ]     = useState('')     // committed skill
  const [skillInput, setSkillInput] = useState('')
  const [expLevel,   setExpLevel]   = useState('')
  const [sort,       setSort]       = useState('newest')
  const [page,       setPage]       = useState(1)

  // ── fetch ─────────────────────────────────────────────────────────────────
  const load = useCallback(async (params) => {
    setLoading(true)
    setApiError(null)
    try {
      const res = await searchFreelancers(params)
      setFreelancers(res.items ?? [])
      setTotal(res.total ?? 0)
      setPages(res.pages ?? 1)
    } catch (e) {
      setApiError(e?.message ?? 'Could not load freelancers.')
      setFreelancers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load({
      search: search || undefined,
      skill: skillQ || undefined,
      experience_level: expLevel || undefined,
      sort,
      page,
      page_size: 12,
    })
  }, [load, search, skillQ, expLevel, sort, page])

  // ── handlers ──────────────────────────────────────────────────────────────
  const submitSearch = (e) => { e.preventDefault(); setSearch(q); setPage(1) }

  const applySkill = () => {
    setSkillQ(skillInput.trim())
    setPage(1)
  }

  const clearAll = () => {
    setQ(''); setSearch(''); setSkillInput(''); setSkillQ('')
    setExpLevel(''); setSort('newest'); setPage(1)
  }

  const hasFilters = search || skillQ || expLevel || sort !== 'newest'

  const handleMessage = useCallback(async (freelancerId) => {
    if (messaging) return
    setMessaging(freelancerId)
    try {
      const conv = await createDirectConversation(freelancerId)
      // Clients → /client/messages; freelancers viewing this page → /freelancer/messages
      const base = user?.role === 'freelancer' ? '/freelancer' : '/client'
      navigate(`${base}/messages?conv=${conv.id}`)
    } catch (e) {
      toast(e?.message ?? 'Could not start conversation.', 'error')
    } finally {
      setMessaging(null)
    }
  }, [messaging, navigate, toast, user?.role])

  return (
    <div className="space-y-6 animate-rise">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Find Freelancers</h1>
        <p className="mt-1 text-sm text-muted">
          Discover skilled professionals and find the right talent for your projects.
        </p>
      </div>

      {/* Search + filters card */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          {/* Free-text search */}
          <form onSubmit={submitSearch} className="flex min-w-0 flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search by name or professional title…"
                className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <Button type="submit" size="sm">Search</Button>
          </form>

          {/* Skill filter */}
          <div className="flex gap-2">
            <div className="relative">
              <Wrench className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applySkill() } }}
                placeholder="Filter by skill…"
                className="h-10 w-44 rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <Button type="button" size="sm" variant="outline" onClick={applySkill}>Apply</Button>
          </div>

          {/* Experience level */}
          <select
            value={expLevel}
            onChange={e => { setExpLevel(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Filter by experience level"
          >
            <option value="">All experience levels</option>
            {EXPERIENCE_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>

          {/* Sort */}
          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Sort freelancers"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-muted hover:border-bad hover:bg-red-50 hover:text-bad transition-colors"
            >
              <X className="h-4 w-4" /> Clear All
            </button>
          )}
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="mt-3 flex flex-wrap gap-2">
            {search && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                "{search}" <button onClick={() => { setQ(''); setSearch('') }}><X className="h-3 w-3" /></button>
              </span>
            )}
            {skillQ && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                Skill: {skillQ}
                <button onClick={() => { setSkillInput(''); setSkillQ('') }}><X className="h-3 w-3" /></button>
              </span>
            )}
            {expLevel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                {expLevel}
                <button onClick={() => setExpLevel('')}><X className="h-3 w-3" /></button>
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Results */}
      {loading ? (
        <LoadingState label="Finding freelancers…" />
      ) : apiError ? (
        <ErrorState
          title="Could not load freelancers"
          text={apiError}
          onRetry={() => load({ search, skill: skillQ, experience_level: expLevel, sort, page })}
        />
      ) : (freelancers ?? []).length === 0 ? (
        <EmptyState
          icon={Users}
          title="No freelancers found"
          text={hasFilters
            ? 'No freelancers match your current filters. Try widening your search.'
            : 'No approved freelancers are registered yet.'}
          action={hasFilters && (
            <Button variant="outline" size="sm" onClick={clearAll}>Clear Filters</Button>
          )}
        />
      ) : (
        <>
          <div className="text-sm text-muted">
            {total} freelancer{total !== 1 ? 's' : ''} found
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {(freelancers ?? []).map(f => (
              <FreelancerCard key={f.id} freelancer={f} onMessage={handleMessage} messaging={messaging} />
            ))}
          </div>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </>
      )}
    </div>
  )
}

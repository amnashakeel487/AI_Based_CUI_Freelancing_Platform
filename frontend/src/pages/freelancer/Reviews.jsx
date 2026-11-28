import { useMemo, useState } from 'react'
import {
  AlertCircle, ChevronDown, ChevronUp, MessageSquare,
  Search, Star, ThumbsUp, TrendingUp, X,
} from 'lucide-react'
import {
  Avatar, Button, Card, EmptyState, ErrorState,
  LoadingState, Modal, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getReviewSummary } from '../../services/reviewsService'
import { formatDate } from '../../data/mock'

// ─── Demo reviews ──────────────────────────────────────────────────────────────

const DEMO_REVIEWS = [
  {
    id: 'r01', rating: 5,
    client_name: 'CS Research Lab',
    project_title: 'AI-Based Student Performance Prediction',
    category: 'AI / Machine Learning',
    comment: 'Exceptional work from start to finish. The model exceeded our accuracy targets and the documentation was thorough. Delivered two days early. Highly recommended.',
    created_at: '2026-11-21T10:00:00Z',
    response: null,
  },
  {
    id: 'r02', rating: 5,
    client_name: 'CUI Commerce Society',
    project_title: 'React E-Commerce Website',
    category: 'Web Development',
    comment: 'Outstanding developer. Communicated clearly throughout the project, understood our requirements without needing revisions, and the final product was exactly what we envisioned.',
    created_at: '2026-11-15T14:00:00Z',
    response: 'Thank you! It was a pleasure working on this project.',
  },
  {
    id: 'r03', rating: 4,
    client_name: 'University Library',
    project_title: 'Database Management System',
    category: 'Database Management',
    comment: 'Very solid database design with proper normalisation and good documentation. Took an extra day for the stored procedures, but the final quality was excellent.',
    created_at: '2026-11-10T09:00:00Z',
    response: null,
  },
  {
    id: 'r04', rating: 5,
    client_name: 'Robotics Club',
    project_title: 'Club Membership Form',
    category: 'Web Development',
    comment: 'Quick delivery, clean code, and responsive design. Went above expectations by adding CSV export without being asked.',
    created_at: '2026-10-28T16:00:00Z',
    response: null,
  },
  {
    id: 'r05', rating: 4,
    client_name: 'Academic Services Office',
    project_title: 'REST API Development',
    category: 'Backend Development',
    comment: 'Good API structure and authentication implementation. JWT setup was clean and the OpenAPI docs were helpful. Would have preferred slightly more test coverage.',
    created_at: '2026-10-20T11:00:00Z',
    response: null,
  },
  {
    id: 'r06', rating: 3,
    client_name: 'CS Department',
    project_title: 'Seminar Poster Set',
    category: 'UI/UX Design',
    comment: 'Work was delivered on time and met basic requirements. The design could have been more creative. Communication was occasionally slow.',
    created_at: '2026-10-10T08:00:00Z',
    response: null,
  },
  {
    id: 'r07', rating: 5,
    client_name: 'Student Affairs',
    project_title: 'Campus Map Redesign',
    category: 'UI/UX Design',
    comment: 'Absolutely brilliant work. The interactive map design exceeded every expectation. Users love the new interface.',
    created_at: '2026-09-25T13:00:00Z',
    response: null,
  },
  {
    id: 'r08', rating: 4,
    client_name: 'Events Office',
    project_title: 'Flask Blog Platform',
    category: 'Backend Development',
    comment: 'Solid Flask implementation. The admin panel was well structured and the authentication worked correctly. Minor UI improvements would have helped.',
    created_at: '2026-09-15T10:00:00Z',
    response: null,
  },
]

// ─── helpers ───────────────────────────────────────────────────────────────────

function computeSummary(reviews) {
  if (!reviews.length) return { avg: 0, total: 0, breakdown: { 5:0,4:0,3:0,2:0,1:0 }, fiveStarCount: 0, positivePct: 0 }
  const breakdown = { 5:0,4:0,3:0,2:0,1:0 }
  reviews.forEach(r => { breakdown[r.rating] = (breakdown[r.rating] || 0) + 1 })
  const total = reviews.length
  const avg   = +(reviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(2)
  const positive = (breakdown[5] + breakdown[4]) / total * 100
  return { avg, total, breakdown, fiveStarCount: breakdown[5], positivePct: Math.round(positive) }
}

function normalise(serverSummary) {
  if (!serverSummary) return null
  const r = serverSummary.recent_reviews || []
  if (!r.length) return null
  return r.map(x => ({
    id: x.id,
    rating: x.rating,
    client_name: x.client_name || 'Client',
    project_title: x.project_title || '—',
    category: x.category || '—',
    comment: x.comment,
    created_at: x.created_at,
    response: null,
  }))
}

function StarRow({ n, filled = true, size = 'md' }) {
  const cls = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-6 w-6' }[size]
  return (
    <span className="flex" aria-label={`${n} out of 5`}>
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={cn(cls, i <= n ? 'fill-warn text-warn' : 'text-line')} />
      ))}
    </span>
  )
}

function RatingBar({ star, count, total }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="flex shrink-0 items-center gap-0.5 w-9">
        {star}<Star className="h-3 w-3 fill-warn text-warn" />
      </span>
      <div className="flex-1 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-warn transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-right text-muted">{count}</span>
    </div>
  )
}

// ─── Reply modal ───────────────────────────────────────────────────────────────

function ReplyModal({ open, review, existing, onClose, onSave }) {
  const [text, setText] = useState(existing || '')
  const [err,  setErr]  = useState('')
  const submit = e => {
    e.preventDefault()
    if (!text.trim()) return setErr('Enter a reply.')
    onSave(review.id, text.trim())
    setText('')
    setErr('')
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Reply' : 'Reply to Review'}
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="reply-form">{existing ? 'Update Reply' : 'Save Reply'}</Button></>}>
      <form id="reply-form" onSubmit={submit} noValidate>
        <div className="mb-3 rounded-lg border border-line bg-page p-3 text-sm">
          <div className="mb-1 flex items-center gap-2"><StarRow n={review?.rating ?? 5} size="sm" /><span className="text-xs text-muted">{review?.client_name}</span></div>
          <p className="text-muted">{review?.comment}</p>
        </div>
        <textarea value={text} onChange={e => { setText(e.target.value); setErr('') }} rows={4}
          placeholder="Write your professional response to this review…"
          className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
        {err && <p className="mt-1 flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err}</p>}
        <p className="mt-2 text-xs text-muted">Demo mode — replies are not visible to clients or stored in a backend.</p>
      </form>
    </Modal>
  )
}

// ─── Review detail modal ───────────────────────────────────────────────────────

function ReviewDetailModal({ open, review, onClose, onReply }) {
  if (!review) return null
  return (
    <Modal open={open} onClose={onClose} title="Review Details"
      footer={
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => { onClose(); onReply(review) }}>
            <MessageSquare className="h-4 w-4" />{review.response ? 'Edit Reply' : 'Reply'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar name={review.client_name} size="md" />
          <div>
            <p className="font-bold text-navy">{review.client_name}</p>
            <p className="text-xs text-muted">{review.project_title} · {review.category}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <StarRow n={review.rating} size="md" />
          <span className="text-xs text-muted">{formatDate(review.created_at)}</span>
        </div>
        <p className="text-sm leading-relaxed text-muted">{review.comment || 'No written feedback.'}</p>
        {review.response && (
          <div className="rounded-lg border border-brand/20 bg-brand-pale/40 p-3">
            <p className="mb-1 text-xs font-bold text-brand">Your Response</p>
            <p className="text-sm text-navy">{review.response}</p>
          </div>
        )}
      </div>
    </Modal>
  )
}

// ─── Review card ───────────────────────────────────────────────────────────────

function ReviewCard({ review, onViewDetails, onReply }) {
  const [expanded, setExpanded] = useState(false)
  const longComment = review.comment && review.comment.length > 160
  const preview = longComment && !expanded ? review.comment.slice(0, 160) + '…' : review.comment

  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Avatar name={review.client_name} size="sm" />
          <div>
            <p className="font-bold text-navy">{review.client_name}</p>
            <p className="flex items-center gap-1 text-xs text-muted">
              {review.project_title}
              {review.category && <><span>·</span><span className="text-brand">{review.category}</span></>}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <StarRow n={review.rating} size="sm" />
          <span className="text-[11px] text-muted">{formatDate(review.created_at)}</span>
        </div>
      </div>

      {review.comment && (
        <div>
          <p className="text-sm leading-relaxed text-muted">{preview}</p>
          {longComment && (
            <button onClick={() => setExpanded(e => !e)} className="mt-1 flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline">
              {expanded ? <><ChevronUp className="h-3 w-3" />Show less</> : <><ChevronDown className="h-3 w-3" />Read more</>}
            </button>
          )}
        </div>
      )}

      {review.response && (
        <div className="rounded-lg border border-brand/20 bg-brand-pale/40 px-3 py-2">
          <p className="text-xs font-bold text-brand mb-0.5">Your response</p>
          <p className="text-xs text-navy">{review.response}</p>
        </div>
      )}

      <div className="flex items-center gap-2 border-t border-line pt-2">
        <button onClick={() => onViewDetails(review)} className="text-xs font-semibold text-brand hover:underline">View Details</button>
        <span className="text-line">·</span>
        <button onClick={() => onReply(review)} className="flex items-center gap-1 text-xs font-semibold text-muted hover:text-brand transition-colors">
          <MessageSquare className="h-3 w-3" />{review.response ? 'Edit reply' : 'Reply'}
        </button>
      </div>
    </Card>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Reviews() {
  const toast = useToast()
  const { data: serverSummary, loading, error, reload } = useAsync(getReviewSummary)

  const [reviews,     setReviews]     = useState(null)   // null = use server/demo
  const [q,           setQ]           = useState('')
  const [starFilter,  setStarFilter]  = useState(0)       // 0 = all
  const [sort,        setSort]        = useState('newest')
  const [viewItem,    setViewItem]    = useState(null)
  const [replyTarget, setReplyTarget] = useState(null)

  // Resolve review list
  const allReviews = reviews ?? (normalise(serverSummary) ?? DEMO_REVIEWS)
  const { avg, total, breakdown, fiveStarCount, positivePct } = useMemo(() => computeSummary(allReviews), [allReviews])

  // ── filter + sort ──
  const filtered = useMemo(() => {
    let list = [...allReviews]
    if (starFilter > 0) list = list.filter(r => r.rating === starFilter)
    if (q.trim()) {
      const lq = q.toLowerCase()
      list = list.filter(r =>
        r.project_title?.toLowerCase().includes(lq) ||
        r.client_name?.toLowerCase().includes(lq) ||
        r.comment?.toLowerCase().includes(lq)
      )
    }
    if (sort === 'oldest')   list.sort((a, b) => a.created_at.localeCompare(b.created_at))
    else if (sort === 'high') list.sort((a, b) => b.rating - a.rating)
    else if (sort === 'low')  list.sort((a, b) => a.rating - b.rating)
    else list.sort((a, b) => b.created_at.localeCompare(a.created_at))
    return list
  }, [allReviews, starFilter, q, sort])

  // ── save reply ──
  const handleSaveReply = (reviewId, text) => {
    setReviews(allReviews.map(r => r.id === reviewId ? { ...r, response: text } : r))
    toast('Reply saved (demo — not visible to client).')
  }

  // ── loading ──
  if (loading && !serverSummary) return (
    <div className="animate-rise space-y-5">
      <div className="h-7 w-44 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
        <div className="space-y-3 lg:col-span-2">
          {[0,1,2].map(i => <div key={i} className="h-36 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
      </div>
    </div>
  )

  if (error && !serverSummary) return <ErrorState title="Could not load reviews" text={error.message} onRetry={reload} />

  return (
    <div className="animate-rise space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Reviews &amp; Ratings</h1>
        <p className="mt-1 text-sm text-muted">View your client feedback, ratings, and professional reputation.</p>
      </div>

      {/* Demo notice */}
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-warn/60 bg-amber-50 px-4 py-2 text-xs text-amber-700">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Demo data — reviews shown are illustrative sample content, not real client feedback.
      </div>

      {/* ── Overview row ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Big rating card */}
        <Card className="flex flex-col items-center justify-center p-6 text-center sm:col-span-2 lg:col-span-1">
          <p className="text-5xl font-extrabold text-navy">{avg > 0 ? avg.toFixed(1) : '—'}</p>
          <div className="mt-2"><StarRow n={Math.round(avg)} size="lg" /></div>
          <p className="mt-2 text-sm text-muted">{total} review{total !== 1 ? 's' : ''}</p>
        </Card>
        {[
          { icon: ThumbsUp,   label: 'Positive Reviews', value: `${positivePct}%`, note: '4★ and above' },
          { icon: Star,       label: '5-Star Reviews',   value: fiveStarCount,     note: 'Excellent ratings' },
          { icon: TrendingUp, label: 'Total Reviews',    value: total,             note: 'Completed projects' },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand">
                <s.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs text-muted">{s.label}</p>
                <p className="text-xl font-extrabold text-navy">{s.value}</p>
              </div>
            </div>
            <p className="mt-1 text-[11px] text-muted">{s.note}</p>
          </Card>
        ))}
      </div>

      {/* ── Rating distribution + insights ── */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Distribution */}
        <Card className="p-5">
          <h3 className="mb-4 font-bold text-navy">Rating Distribution</h3>
          <div className="space-y-2.5">
            {[5,4,3,2,1].map(s => (
              <button key={s} onClick={() => setStarFilter(starFilter === s ? 0 : s)}
                className={cn('w-full rounded-lg px-1 py-0.5 transition-colors hover:bg-brand-pale/40',
                  starFilter === s && 'bg-brand-pale')}>
                <RatingBar star={s} count={breakdown[s] || 0} total={total} />
              </button>
            ))}
          </div>
          {starFilter > 0 && (
            <button onClick={() => setStarFilter(0)} className="mt-3 w-full text-xs font-semibold text-brand hover:underline">
              Clear filter
            </button>
          )}
        </Card>

        {/* Performance insights */}
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-1 font-bold text-navy">Your Performance Insights</h3>
          <p className="mb-4 text-xs text-muted">Illustrative demo insights — not generated by a real AI analysis.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: '🌟', label: 'Most Appreciated Skill',  value: 'On-time delivery & clear communication' },
              { icon: '💬', label: 'Common Positive Feedback', value: 'Clients frequently mention code quality and documentation' },
              { icon: '📈', label: 'Satisfaction Trend',       value: `${positivePct}% of clients rated 4★ or above — above average` },
              { icon: '🎯', label: 'Area for Improvement',     value: 'Increasing test coverage mentioned in 2 reviews' },
            ].map(item => (
              <div key={item.label} className="rounded-xl border border-line bg-page p-3">
                <p className="mb-1 text-lg">{item.icon}</p>
                <p className="text-xs font-bold text-navy">{item.label}</p>
                <p className="mt-0.5 text-xs text-muted">{item.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Filters row ── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search reviews…"
            className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20" />
          {q && <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-navy"><X className="h-3.5 w-3.5" /></button>}
        </div>

        {/* Star filters */}
        <div className="flex gap-1">
          <button onClick={() => setStarFilter(0)}
            className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
              starFilter === 0 ? 'bg-brand text-white' : 'text-muted hover:bg-brand-pale hover:text-navy')}>
            All
          </button>
          {[5,4,3,2,1].map(s => (
            <button key={s} onClick={() => setStarFilter(starFilter === s ? 0 : s)}
              className={cn('flex items-center gap-0.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                starFilter === s ? 'bg-brand text-white' : 'text-muted hover:bg-brand-pale hover:text-navy')}>
              {s}<Star className={cn('h-3 w-3', starFilter === s ? 'fill-white text-white' : 'fill-warn text-warn')} />
            </button>
          ))}
        </div>

        {/* Sort */}
        <select value={sort} onChange={e => setSort(e.target.value)}
          className="h-9 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none">
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="high">Highest Rating</option>
          <option value="low">Lowest Rating</option>
        </select>
      </div>

      {/* ── Result count ── */}
      <p className="text-sm text-muted">
        <strong className="text-navy">{filtered.length}</strong> review{filtered.length !== 1 ? 's' : ''}
      </p>

      {/* ── Review list ── */}
      {total === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white py-14 text-center">
          <Star className="mb-3 h-10 w-10 text-muted/40" />
          <p className="font-bold text-navy">No reviews yet</p>
          <p className="mt-1.5 max-w-sm text-sm text-muted">
            Reviews appear here after a client approves and completes a project.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white py-10 text-center">
          <Search className="mb-2 h-7 w-7 text-muted/40" />
          <p className="font-semibold text-navy">No matching reviews</p>
          <p className="mt-0.5 text-sm text-muted">Try a different filter or search term.</p>
          <Button variant="outline" size="sm" className="mt-3"
            onClick={() => { setStarFilter(0); setQ('') }}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map(r => (
            <ReviewCard key={r.id} review={r}
              onViewDetails={setViewItem}
              onReply={setReplyTarget}
            />
          ))}
        </div>
      )}

      {/* ── Modals ── */}
      <ReviewDetailModal
        open={!!viewItem}
        review={viewItem}
        onClose={() => setViewItem(null)}
        onReply={r => { setViewItem(null); setReplyTarget(r) }}
      />

      <ReplyModal
        open={!!replyTarget}
        review={replyTarget}
        existing={replyTarget?.response || ''}
        onClose={() => setReplyTarget(null)}
        onSave={handleSaveReply}
      />
    </div>
  )
}

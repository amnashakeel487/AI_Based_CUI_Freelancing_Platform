/**
 * Client Reviews & Ratings — /client/reviews
 *
 * APIs used (all authenticated client-only):
 *   GET  /reviews/client/summary    — stats
 *   GET  /reviews/client/reviewable — projects eligible for review
 *   GET  /reviews/client/submitted  — reviews already submitted
 *   POST /reviews/                  — submit a new review
 *
 * Business rules enforced by backend:
 *   - Project must be `completed`.
 *   - Client must own the project.
 *   - Only the accepted freelancer is reviewed.
 *   - One review per project (DB UNIQUE(project_id, freelancer_id)).
 */
import { useEffect, useState } from 'react'
import {
  Briefcase, Calendar, CheckCircle2, MessageSquare,
  Search, Star, Users, X,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState,
  LoadingState, Modal, cn, useToast,
} from '../../components/ui'
import {
  getClientReviewSummary,
  getReviewableProjects,
  getClientSubmittedReviews,
  submitReview,
} from '../../services/clientReviewsService'
import { clearApiCache } from '../../services/api'

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
function fmtPKR(n) {
  return n != null ? `PKR ${Number(n).toLocaleString('en-PK')}` : null
}

function Initials({ name = '?', url, size = 'md' }) {
  const cls = { sm: 'h-9 w-9 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-14 w-14 text-base' }[size]
  const initials = (name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  if (url) return <img src={url} alt={name} className={cn('shrink-0 rounded-full object-cover', cls)} />
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white', cls)}>
      {initials}
    </span>
  )
}

// ── Star picker ────────────────────────────────────────────────────────────────

function StarPicker({ value, onChange, size = 'lg' }) {
  const [hovered, setHovered] = useState(0)
  const sz = size === 'lg' ? 'h-8 w-8' : 'h-5 w-5'
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n !== 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          className="transition-transform hover:scale-110 focus:outline-none"
        >
          <Star className={cn(
            sz, 'transition-colors',
            n <= (hovered || value)
              ? 'fill-amber-400 text-amber-400'
              : 'fill-slate-200 text-slate-200',
          )} />
        </button>
      ))}
    </div>
  )
}

// ── Star display ───────────────────────────────────────────────────────────────

function Stars({ rating, size = 'sm' }) {
  const sz = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i}
          className={cn(sz, i <= rating ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200')} />
      ))}
    </span>
  )
}

// ── Review modal ───────────────────────────────────────────────────────────────

function ReviewModal({ project, open, onClose, onSuccess }) {
  const toast = useToast()
  const [rating,  setRating]  = useState(0)
  const [comment, setComment] = useState('')
  const [err,     setErr]     = useState('')
  const [busy,    setBusy]    = useState(false)

  // Reset whenever a new project is opened
  useEffect(() => {
    if (open) { setRating(0); setComment(''); setErr('') }
  }, [open, project?.project_id])

  const submit = async () => {
    if (!rating) { setErr('Please select a star rating.'); return }
    setBusy(true)
    setErr('')
    try {
      await submitReview({
        project_id: project.project_id,
        rating,
        comment: comment.trim() || undefined,
      })
      clearApiCache()
      toast('Review submitted — thank you!')
      onSuccess()
      onClose()
    } catch (e) {
      const msg = e?.message ?? 'Failed to submit review.'
      // Surface business-rule errors clearly
      if (msg.includes('already reviewed')) {
        setErr('You have already reviewed this project.')
      } else if (msg.includes('completed')) {
        setErr('This project is not marked as completed yet.')
      } else {
        setErr(msg)
      }
    } finally {
      setBusy(false)
    }
  }

  if (!project) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Review Freelancer"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={busy} disabled={!rating}>
            Submit Review
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Freelancer identity */}
        <div className="flex items-center gap-3">
          <Initials name={project.freelancer_name} url={project.freelancer_avatar_url} />
          <div>
            <p className="font-bold text-navy">{project.freelancer_name}</p>
            <p className="text-sm text-muted">{project.project_title}</p>
          </div>
        </div>

        {/* Rating */}
        <div>
          <p className="mb-2 text-sm font-semibold text-navy">
            Your rating <span className="text-bad">*</span>
          </p>
          <StarPicker value={rating} onChange={v => { setRating(v); setErr('') }} />
          <p className="mt-1 text-xs text-muted">
            {rating === 0 && 'Tap a star to rate'}
            {rating === 1 && 'Poor'}
            {rating === 2 && 'Fair'}
            {rating === 3 && 'Good'}
            {rating === 4 && 'Very good'}
            {rating === 5 && 'Excellent!'}
          </p>
        </div>

        {/* Comment */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy">
            Written feedback <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            rows={4}
            value={comment}
            onChange={e => setComment(e.target.value)}
            placeholder="Describe the quality of work, communication, and professionalism…"
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        {err && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-bad">
            {err}
          </p>
        )}
      </div>
    </Modal>
  )
}

// ── Reviewable project card ────────────────────────────────────────────────────

function ReviewableCard({ project, onReview }) {
  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <Initials name={project.freelancer_name} url={project.freelancer_avatar_url} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-navy">{project.project_title}</h3>
          <p className="text-sm text-muted">{project.freelancer_name}</p>
        </div>
        <Badge tone="success">Completed</Badge>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {project.completed_at && (
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> {fmtDate(project.completed_at)}
          </span>
        )}
        {project.agreed_amount && (
          <span className="flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5" /> {fmtPKR(project.agreed_amount)}
          </span>
        )}
      </div>

      <Button size="sm" onClick={() => onReview(project)} className="mt-auto">
        <Star className="h-3.5 w-3.5" /> Write a Review
      </Button>
    </Card>
  )
}

// ── Submitted review card ──────────────────────────────────────────────────────

function SubmittedCard({ review }) {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <Initials name={review.freelancer_name ?? 'F'} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-navy">{review.freelancer_name ?? 'Freelancer'}</p>
            <Stars rating={review.rating} />
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {review.project_title}
            {review.created_at && ` · ${fmtDate(review.created_at)}`}
          </p>
        </div>
      </div>
      {review.comment && (
        <p className="mt-3 text-sm leading-relaxed text-muted">{review.comment}</p>
      )}
    </Card>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClientReviews() {
  const [summary,     setSummary]     = useState(null)
  const [reviewable,  setReviewable]  = useState(null)
  const [submitted,   setSubmitted]   = useState(null)
  const [loading,     setLoading]     = useState(true)
  const [error,       setError]       = useState(null)

  // filters on submitted list
  const [q,       setQ]       = useState('')
  const [search,  setSearch]  = useState('')

  // modal
  const [modalProject, setModalProject] = useState(null)

  const loadAll = async () => {
    setLoading(true)
    setError(null)
    try {
      const [sum, rev, sub] = await Promise.all([
        getClientReviewSummary(),
        getReviewableProjects(),
        getClientSubmittedReviews(),
      ])
      setSummary(sum)
      setReviewable(rev ?? [])
      setSubmitted(sub ?? [])
    } catch (e) {
      setError(e?.message ?? 'Could not load review data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAll() }, [])

  const filteredSubmitted = (submitted ?? []).filter(r => {
    if (!search) return true
    const s = search.toLowerCase()
    return (r.freelancer_name ?? '').toLowerCase().includes(s)
      || (r.project_title ?? '').toLowerCase().includes(s)
  })

  if (loading) return <LoadingState label="Loading reviews…" />
  if (error)   return <ErrorState title="Could not load reviews" text={error} onRetry={loadAll} />

  const sum = summary ?? { total_submitted: 0, avg_rating_given: 0, freelancers_reviewed: 0 }

  return (
    <div className="space-y-8 animate-rise">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Reviews & Ratings</h1>
        <p className="mt-1 text-sm text-muted">
          Rate the freelancers you have worked with and review your submitted feedback.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Star,         label: 'Reviews Submitted',   value: sum.total_submitted },
          { icon: CheckCircle2, label: 'Avg Rating Given',    value: sum.avg_rating_given > 0 ? sum.avg_rating_given.toFixed(1) : '—' },
          { icon: Users,        label: 'Freelancers Reviewed', value: sum.freelancers_reviewed },
        ].map(({ icon: Icon, label, value }) => (
          <Card key={label} className="flex items-center gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-pale text-brand">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-muted">{label}</p>
              <p className="text-2xl font-extrabold text-navy">{value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Pending reviews ── */}
      <section>
        <h2 className="mb-4 font-bold text-navy">
          Freelancers to Review
          {reviewable?.length > 0 && (
            <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-white">
              {reviewable.length}
            </span>
          )}
        </h2>
        {reviewable?.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No pending reviews"
            text="Reviews become available once a project is marked as completed."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reviewable.map(p => (
              <ReviewableCard key={p.project_id} project={p} onReview={setModalProject} />
            ))}
          </div>
        )}
      </section>

      {/* ── Submitted reviews ── */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-navy">Submitted Reviews</h2>
          {/* Search */}
          <form
            onSubmit={e => { e.preventDefault(); setSearch(q) }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search freelancer or project…"
                className="h-9 w-56 rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <Button type="submit" size="sm" variant="outline">Search</Button>
            {search && (
              <button
                type="button"
                onClick={() => { setQ(''); setSearch('') }}
                className="flex h-9 items-center gap-1 rounded-lg border border-line bg-white px-2 text-sm text-muted hover:border-bad hover:text-bad"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
        </div>

        {filteredSubmitted.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={search ? 'No matching reviews' : 'No reviews submitted yet'}
            text={search ? 'Try a different search term.' : 'Your submitted reviews will appear here.'}
          />
        ) : (
          <div className="space-y-4">
            {filteredSubmitted.map(r => (
              <SubmittedCard key={r.id} review={r} />
            ))}
          </div>
        )}
      </section>

      {/* Review modal */}
      <ReviewModal
        project={modalProject}
        open={!!modalProject}
        onClose={() => setModalProject(null)}
        onSuccess={loadAll}
      />
    </div>
  )
}

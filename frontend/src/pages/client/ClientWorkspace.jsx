/**
 * Client Project Workspace — /client/projects/:projectId/workspace
 *
 * Shows the full project workspace to the authenticated client:
 *  • Project overview (title, description, status, skills, budget, deadline)
 *  • Hired freelancer info (from accepted bid — not from browsing)
 *  • Milestones progress
 *  • Submissions (with approve / request revision actions)
 *  • Activity log
 *
 * API: GET  /api/v1/client/hired-freelancers/{id}/workspace
 *      POST /api/v1/client/hired-freelancers/{id}/submissions/{sid}/review
 */
import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, Briefcase, Calendar, CheckCircle2, Circle,
  Clock, FileText, MessageSquare, TrendingUp, User,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState,
  LoadingState, Modal, Progress, StatusBadge, Tabs, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getClientWorkspace, reviewSubmission } from '../../services/contractsService'
import { clearApiCache } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import ProjectChat from '../../components/ProjectChat'

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
function fmtPKR(n) {
  return n != null ? `PKR ${Number(n).toLocaleString('en-PK')}` : '—'
}
function relTime(d) {
  if (!d) return ''
  const ms = Date.now() - new Date(d).getTime()
  const mins = Math.floor(ms / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

// ── Submission review modal ────────────────────────────────────────────────────

function ReviewModal({ submission, projectId, open, onClose, onDone }) {
  const toast   = useToast()
  const [decision, setDecision] = useState('')
  const [notes,    setNotes]    = useState('')
  const [busy,     setBusy]     = useState(false)
  const [err,      setErr]      = useState('')

  const submit = async () => {
    if (!decision) { setErr('Select a decision.'); return }
    setBusy(true)
    try {
      await reviewSubmission(projectId, submission.id, { decision, notes: notes || undefined })
      clearApiCache()
      toast(decision === 'approved' ? 'Submission approved — project completed!' : 'Revision requested.')
      onDone()
      onClose()
    } catch (e) {
      toast(e?.message ?? 'Review failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Review Submission"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            variant={decision === 'approved' ? 'primary' : 'danger'}
            onClick={submit}
            loading={busy}
            disabled={!decision}
          >
            {decision === 'approved' ? 'Approve Work' : decision === 'revision_requested' ? 'Request Revision' : 'Submit Review'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {submission?.notes && (
          <div className="rounded-lg border border-line bg-page p-3 text-sm text-muted">
            <p className="mb-1 font-semibold text-navy">Freelancer notes:</p>
            {submission.notes}
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-semibold text-navy">Your decision <span className="text-bad">*</span></p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { v: 'approved',          label: '✓ Approve',         desc: 'Mark project as completed' },
              { v: 'revision_requested', label: '↻ Request Revision', desc: 'Ask for changes' },
            ].map(opt => (
              <button key={opt.v} type="button" onClick={() => { setDecision(opt.v); setErr('') }}
                className={cn(
                  'rounded-xl border p-3 text-left transition-all',
                  decision === opt.v
                    ? (opt.v === 'approved' ? 'border-ok bg-emerald-50' : 'border-warn bg-amber-50')
                    : 'border-line bg-white hover:border-brand/40'
                )}>
                <p className="text-sm font-bold text-navy">{opt.label}</p>
                <p className="mt-0.5 text-xs text-muted">{opt.desc}</p>
              </button>
            ))}
          </div>
          {err && <p className="mt-1 text-xs text-bad">{err}</p>}
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy">
            Message to freelancer <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder={decision === 'approved' ? 'Great work!' : 'Please update…'}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>
      </div>
    </Modal>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClientWorkspace() {
  const { projectId } = useParams()
  const toast = useToast()

  const fetchWs  = useCallback(() => getClientWorkspace(projectId), [projectId])
  const { data: ws, loading, error, reload } = useAsync(fetchWs, [projectId])

  const { user } = useAuth()
  const [tab, setTab]           = useState('overview')
  const [reviewSub, setReviewSub] = useState(null)

  if (loading) return <LoadingState label="Loading workspace…" />
  if (error)   return (
    <ErrorState title="Could not load workspace" text={error.message} onRetry={reload} />
  )
  if (!ws) return <ErrorState title="Project not found" />

  const initials = (ws.freelancer_name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  const pendingSubs = (ws.submissions ?? []).filter(s => s.status === 'pending')

  const TABS = [
    { value: 'overview',    label: 'Overview' },
    { value: 'milestones',  label: `Milestones (${ws.milestones?.length ?? 0})` },
    { value: 'submissions', label: `Submissions${pendingSubs.length ? ` ·${pendingSubs.length}` : ''}` },
    { value: 'messages',    label: 'Messages' },
    { value: 'activity',    label: 'Activity' },
  ]

  return (
    <div className="space-y-6 animate-rise">
      {/* Back + header */}
      <div>
        <Link to="/client/projects"
          className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
          <ArrowLeft className="h-4 w-4" /> My Projects
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-navy">{ws.title}</h1>
              <StatusBadge status={ws.status} />
            </div>
            {ws.category && <p className="mt-1 text-sm text-muted">{ws.category}</p>}
          </div>
          <Button to={`/client/freelancers/${ws.freelancer_id}`} variant="outline" size="sm">
            <User className="h-4 w-4" /> View Freelancer Profile
          </Button>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-muted">Agreed Amount</p>
            <p className="text-lg font-extrabold text-navy">{fmtPKR(ws.agreed_amount)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-muted">Delivery</p>
            <p className="text-lg font-extrabold text-navy">{ws.delivery_days} days</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
            <Calendar className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-muted">Deadline</p>
            <p className="text-lg font-extrabold text-navy">{fmtDate(ws.deadline)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs text-muted">Progress</p>
            <p className="text-lg font-extrabold text-navy">{ws.progress}%</p>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {/* ── Overview ── */}
      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            {/* Description */}
            <Card className="p-5">
              <h2 className="mb-2 font-bold text-navy">Project Description</h2>
              <p className="text-sm leading-relaxed text-muted">
                {ws.description || <span className="italic text-muted">No description provided.</span>}
              </p>
            </Card>

            {/* Skills */}
            {ws.skills?.length > 0 && (
              <Card className="p-5">
                <h2 className="mb-3 font-bold text-navy">Required Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {ws.skills.map(s => (
                    <span key={s} className="rounded-md bg-brand-pale px-2.5 py-1 text-sm font-medium text-brand">{s}</span>
                  ))}
                </div>
              </Card>
            )}

            {/* Milestone progress */}
            {ws.milestones_total > 0 && (
              <Card className="p-5">
                <h2 className="mb-3 font-bold text-navy">Milestone Progress</h2>
                <Progress value={ws.progress} label={`${ws.milestones_done} / ${ws.milestones_total} milestones`} />
              </Card>
            )}
          </div>

          {/* Freelancer card */}
          <Card className="p-5 self-start">
            <h2 className="mb-4 font-bold text-navy">Hired Freelancer</h2>
            <div className="flex items-center gap-3">
              {ws.freelancer_avatar_url
                ? <img src={ws.freelancer_avatar_url} alt={ws.freelancer_name}
                    className="h-12 w-12 rounded-full object-cover" />
                : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                    {initials}
                  </span>
              }
              <div>
                <p className="font-bold text-navy">{ws.freelancer_name}</p>
                {ws.freelancer_headline && <p className="text-sm text-muted">{ws.freelancer_headline}</p>}
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Agreed amount</span>
                <span className="font-semibold text-navy">{fmtPKR(ws.agreed_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Delivery</span>
                <span className="font-semibold text-navy">{ws.delivery_days} days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Status</span>
                <StatusBadge status={ws.status} />
              </div>
            </div>
            <Button size="sm" variant="outline" to={`/client/freelancers/${ws.freelancer_id}`}
              className="mt-4 w-full">
              View Full Profile
            </Button>
          </Card>
        </div>
      )}

      {/* ── Milestones ── */}
      {tab === 'milestones' && (
        <Card className="p-5">
          {(ws.milestones ?? []).length === 0 ? (
            <EmptyState icon={CheckCircle2} title="No milestones"
              text="No milestones have been added for this project yet." />
          ) : (
            <div className="space-y-3">
              {ws.milestones.map((m, i) => (
                <div key={m.id}
                  className="flex items-center gap-3 rounded-xl border border-line bg-page px-4 py-3">
                  {m.done
                    ? <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" />
                    : <Circle className="h-5 w-5 shrink-0 text-muted" />
                  }
                  <span className={cn('text-sm font-semibold', m.done ? 'line-through text-muted' : 'text-navy')}>
                    {m.title}
                  </span>
                  <Badge tone={m.done ? 'success' : 'neutral'} className="ml-auto">
                    {m.done ? 'Done' : 'Pending'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ── Submissions ── */}
      {tab === 'submissions' && (
        <div className="space-y-4">
          {(ws.submissions ?? []).length === 0 ? (
            <EmptyState icon={FileText} title="No submissions yet"
              text="The freelancer has not yet submitted any work for review." />
          ) : (
            ws.submissions.map(s => (
              <Card key={s.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={s.status} />
                      <span className="text-xs text-muted">{fmtDate(s.created_at)}</span>
                    </div>
                    {s.notes && (
                      <p className="mt-2 text-sm text-muted leading-relaxed">{s.notes}</p>
                    )}
                    {s.link && (
                      <a href={s.link} target="_blank" rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
                        View deliverable →
                      </a>
                    )}
                    {s.file_path && (
                      <p className="mt-1 text-xs text-muted">File: {s.file_path.split('/').pop()}</p>
                    )}
                  </div>
                  {s.status === 'pending' && (
                    <Button size="sm" onClick={() => setReviewSub(s)}>
                      Review
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* ── Messages ── */}
      {tab === 'messages' && (
        <ProjectChat
          projectId={projectId}
          myUserId={user?.id}
          myName={user?.full_name ?? 'You'}
        />
      )}

      {/* ── Activity ── */}
      {tab === 'activity' && (
        <Card className="p-5">
          {(ws.activity ?? []).length === 0 ? (
            <EmptyState icon={TrendingUp} title="No activity yet"
              text="Project activity and updates will appear here." />
          ) : (
            <ol className="space-y-4">
              {ws.activity.map((a, i) => (
                <li key={a.id} className="relative flex gap-3">
                  {i < ws.activity.length - 1 && (
                    <span className="absolute left-4 top-8 h-full w-px bg-line" aria-hidden />
                  )}
                  <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-pale text-brand">
                    <TrendingUp className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm text-navy">{a.text}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {a.actor_name && <span className="font-medium">{a.actor_name} · </span>}
                      {relTime(a.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      )}

      {/* Review modal */}
      <ReviewModal
        open={!!reviewSub}
        submission={reviewSub}
        projectId={projectId}
        onClose={() => setReviewSub(null)}
        onDone={() => { clearApiCache(); reload() }}
      />
    </div>
  )
}

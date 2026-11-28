/**
 * Client Payments & Transactions — /client/payments
 *
 * Read-only view of transactions where the authenticated client is the payer.
 *
 * Data: GET /api/v1/client/payments/summary
 *       GET /api/v1/client/payments/transactions
 *       GET /api/v1/client/payments/transactions/{id}  (modal detail)
 *
 * No payment gateway is integrated. The transactions table is an admin ledger.
 * This page shows historical payment records; initiating payments requires
 * future gateway integration (see section "Remaining limitations" in docs).
 */
import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle, ArrowUpRight, Calendar, CheckCircle2,
  Clock, CreditCard, Info, RefreshCw, Search,
  TrendingUp, Wallet, X,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState,
  LoadingState, Modal, Pagination, StatusBadge, cn, useToast,
} from '../../components/ui'
import {
  getPaymentSummary, getClientTransactions, getClientTransaction,
} from '../../services/clientPaymentsService'

// ── constants ─────────────────────────────────────────────────────────────────

const TX_STATUSES = [
  { value: 'held_in_escrow', label: 'Pending Release' },
  { value: 'released',       label: 'Paid / Released' },
  { value: 'refunded',       label: 'Refunded' },
]

const SORT_OPTIONS = [
  { value: 'newest',      label: 'Newest first' },
  { value: 'oldest',      label: 'Oldest first' },
  { value: 'amount_high', label: 'Amount: high → low' },
  { value: 'amount_low',  label: 'Amount: low → high' },
]

const STATUS_META = {
  held_in_escrow: { label: 'Pending Release', bg: 'bg-amber-50  text-amber-700', dot: 'bg-amber-500' },
  released:       { label: 'Paid',            bg: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  refunded:       { label: 'Refunded',        bg: 'bg-blue-50   text-brand',     dot: 'bg-brand' },
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const fmtPKR = (n) =>
  n != null ? `PKR ${Number(n).toLocaleString('en-PK', { minimumFractionDigits: 0 })}` : '—'

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

const shortId = (id) => id ? id.slice(0, 8).toUpperCase() : '—'

// ── Stat card ──────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color = 'brand', note, onClick, active }) {
  const palette = {
    brand:  'bg-brand-pale text-brand',
    amber:  'bg-amber-50 text-amber-600',
    green:  'bg-emerald-50 text-emerald-600',
    slate:  'bg-slate-100 text-slate-600',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-4 rounded-xl border p-5 text-left transition-all hover:shadow-md w-full',
        active ? 'border-brand bg-brand text-white' : 'border-line bg-white',
      )}
    >
      <span className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
        active ? 'bg-white/20' : palette[color],
      )}>
        <Icon className={cn('h-5 w-5', active && 'text-white')} />
      </span>
      <div>
        <p className={cn('text-xs font-semibold', active ? 'text-blue-100' : 'text-muted')}>{label}</p>
        <p className={cn('text-xl font-extrabold leading-tight', active ? 'text-white' : 'text-navy')}>
          {value}
        </p>
        {note && <p className={cn('text-[11px]', active ? 'text-blue-100' : 'text-muted')}>{note}</p>}
      </div>
    </button>
  )
}

// ── Transaction row ────────────────────────────────────────────────────────────

function TxRow({ tx, onView }) {
  const meta = STATUS_META[tx.status] ?? { label: tx.status, bg: 'bg-slate-100 text-slate-600' }
  return (
    <tr className="border-b border-line transition-colors last:border-0 hover:bg-brand-pale/20">
      <td className="px-4 py-3 font-mono text-xs text-muted">{shortId(tx.id)}</td>
      <td className="max-w-[180px] truncate px-4 py-3 text-sm font-semibold text-navy">
        {tx.project_title ?? <span className="italic text-muted">No project</span>}
      </td>
      <td className="px-4 py-3 text-sm text-muted">{tx.payee_name ?? '—'}</td>
      <td className="px-4 py-3 text-sm font-extrabold text-navy">{fmtPKR(tx.amount)}</td>
      <td className="px-4 py-3">
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', meta.bg)}>
          {meta.label}
        </span>
      </td>
      <td className="px-4 py-3 text-sm text-muted">{fmtDate(tx.created_at)}</td>
      <td className="px-4 py-3">
        <button
          type="button"
          onClick={() => onView(tx)}
          className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-pale transition-colors"
        >
          Details <ArrowUpRight className="h-3 w-3" />
        </button>
      </td>
    </tr>
  )
}

// ── Transaction detail modal ───────────────────────────────────────────────────

function TxModal({ tx, open, onClose }) {
  if (!tx) return null
  const meta = STATUS_META[tx.status] ?? { label: tx.status, bg: 'bg-slate-100 text-slate-600' }
  const rows = [
    ['Transaction ID',  tx.id],
    ['Project',         tx.project_title ?? '—'],
    ['Freelancer',      tx.payee_name ?? '—'],
    ['Amount',          fmtPKR(tx.amount)],
    ['Status',          meta.label],
    ['Date',            fmtDate(tx.created_at)],
    ['Released At',     tx.released_at ? fmtDate(tx.released_at) : '—'],
  ]
  return (
    <Modal open={open} onClose={onClose} title="Transaction Details"
      footer={<Button variant="outline" onClick={onClose}>Close</Button>}>
      <div className="space-y-4">
        <div className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', meta.bg)}>
          {meta.label}
        </div>
        <dl className="divide-y divide-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5 text-sm">
              <dt className="font-semibold text-muted">{k}</dt>
              <dd className="break-all text-right font-medium text-navy">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-start gap-2 rounded-lg border border-dashed border-brand/30 bg-brand-pale/40 p-3 text-xs text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          Payment records are managed by the platform administrator. No invoice
          or receipt PDF is available yet — this requires future gateway integration.
        </div>
      </div>
    </Modal>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClientPayments() {
  const toast = useToast()

  // ── summary ───────────────────────────────────────────────────────────────
  const [summary,     setSummary]     = useState(null)
  const [sumLoading,  setSumLoading]  = useState(true)
  const [sumError,    setSumError]    = useState(null)

  // ── transaction list ──────────────────────────────────────────────────────
  const [txList,      setTxList]      = useState(null)
  const [listLoading, setListLoading] = useState(true)
  const [listError,   setListError]   = useState(null)
  const [total,       setTotal]       = useState(0)
  const [pages,       setPages]       = useState(1)

  // ── filters ───────────────────────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState('')
  const [sort,         setSort]         = useState('newest')
  const [page,         setPage]         = useState(1)

  // ── detail modal ──────────────────────────────────────────────────────────
  const [detailTx, setDetailTx] = useState(null)

  // ── loads ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    setSumLoading(true)
    setSumError(null)
    getPaymentSummary()
      .then(setSummary)
      .catch(e => setSumError(e?.message ?? 'Could not load payment summary.'))
      .finally(() => setSumLoading(false))
  }, [])

  const PAGE_SIZE = 20
  const loadList = useCallback(async (params) => {
    setListLoading(true)
    setListError(null)
    try {
      const rows = await getClientTransactions(params)
      setTxList(rows ?? [])
      // Backend returns all matching rows; pagination is page-based
      setTotal(rows?.length ?? 0)
      setPages(Math.max(1, Math.ceil((rows?.length ?? 0) / PAGE_SIZE)))
    } catch (e) {
      setListError(e?.message ?? 'Could not load transactions.')
      setTxList([])
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    loadList({ status: statusFilter || undefined, sort, page, page_size: PAGE_SIZE })
  }, [loadList, statusFilter, sort, page])

  // ── handlers ──────────────────────────────────────────────────────────────

  const toggleStatus = (s) => { setStatusFilter(p => p === s ? '' : s); setPage(1) }
  const clearFilters = () => { setStatusFilter(''); setSort('newest'); setPage(1) }
  const hasFilters = statusFilter || sort !== 'newest'

  const viewDetail = async (tx) => {
    // Fetch fresh from backend to confirm ownership and get latest status
    try {
      const fresh = await getClientTransaction(tx.id)
      setDetailTx(fresh)
    } catch {
      setDetailTx(tx)   // fall back to list data
    }
  }

  // ── Summary stats ─────────────────────────────────────────────────────────
  const sumStats = summary ?? { total_paid: 0, held_in_escrow: 0, total_refunded: 0, transaction_count: 0 }

  return (
    <div className="space-y-6 animate-rise">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Payments & Transactions</h1>
          <p className="mt-1 text-sm text-muted">View your payment history and transaction records.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSumLoading(true)
            getPaymentSummary().then(setSummary).catch(() => {}).finally(() => setSumLoading(false))
            loadList({ status: statusFilter || undefined, sort, page })
          }}
          className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-muted hover:bg-brand-pale hover:text-brand transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Gateway notice */}
      <div className="flex items-start gap-2 rounded-xl border border-dashed border-brand/30 bg-brand-pale/40 p-4 text-sm text-navy">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <div>
          <p className="font-semibold">No payment gateway is currently integrated.</p>
          <p className="mt-0.5 text-muted text-xs">
            Transaction records below are created by the platform administrator when real payments occur.
            Automated escrow, automatic fund release, and online checkout require future gateway integration
            (e.g. JazzCash, EasyPaisa, or Stripe).
          </p>
        </div>
      </div>

      {/* Summary cards */}
      {sumLoading ? (
        <LoadingState label="Loading summary…" />
      ) : sumError ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-bad">{sumError}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Paid"
            value={fmtPKR(sumStats.total_paid)}
            icon={CheckCircle2}
            color="green"
            note="Released transactions"
            active={statusFilter === 'released'}
            onClick={() => toggleStatus('released')}
          />
          <StatCard
            label="Pending Release"
            value={fmtPKR(sumStats.held_in_escrow)}
            icon={Clock}
            color="amber"
            note="Held in escrow"
            active={statusFilter === 'held_in_escrow'}
            onClick={() => toggleStatus('held_in_escrow')}
          />
          <StatCard
            label="Total Refunded"
            value={fmtPKR(sumStats.total_refunded)}
            icon={TrendingUp}
            color="brand"
            note="Returned to you"
            active={statusFilter === 'refunded'}
            onClick={() => toggleStatus('refunded')}
          />
          <StatCard
            label="Transactions"
            value={sumStats.transaction_count}
            icon={Wallet}
            color="slate"
            note="All time"
            active={false}
            onClick={clearFilters}
          />
        </div>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {TX_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>

          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Sort transactions"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-muted hover:border-bad hover:bg-red-50 hover:text-bad transition-colors"
            >
              <X className="h-4 w-4" /> Clear
            </button>
          )}

          <span className="ml-auto flex items-center text-xs text-muted self-center">
            {txList?.length ?? 0} record{(txList?.length ?? 0) !== 1 ? 's' : ''}
          </span>
        </div>
      </Card>

      {/* Transaction table */}
      {listLoading ? (
        <LoadingState label="Loading transactions…" />
      ) : listError ? (
        <ErrorState
          title="Could not load transactions"
          text={listError}
          onRetry={() => loadList({ status: statusFilter || undefined, sort, page })}
        />
      ) : (txList ?? []).length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No transactions found"
          text={hasFilters
            ? 'No transactions match the current filters.'
            : 'No payment records yet. Transaction records appear here once the administrator processes project payments.'}
          action={hasFilters && (
            <Button variant="outline" size="sm" onClick={clearFilters}>Clear Filters</Button>
          )}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-card">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-page">
                  {['Ref', 'Project', 'Freelancer', 'Amount', 'Status', 'Date', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(txList ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(tx => (
                  <TxRow key={tx.id} tx={tx} onView={viewDetail} />
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pages={pages} onChange={setPage} />
        </>
      )}

      {/* Transaction detail modal */}
      <TxModal tx={detailTx} open={!!detailTx} onClose={() => setDetailTx(null)} />
    </div>
  )
}

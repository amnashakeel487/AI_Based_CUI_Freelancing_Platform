import { useMemo, useState } from 'react'
import {
  AlertCircle, ArrowDownLeft, ArrowUpRight, Banknote,
  CheckCircle2, Clock, CreditCard, DollarSign, Search,
  TrendingUp, Wallet, X,
} from 'lucide-react'
import {
  Button, Card, ConfirmDialog, EmptyState, ErrorState,
  LoadingState, Modal, StatCard, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getEarningsSummary, getTransactions } from '../../services/earningsService'
import { formatDate, formatPKR } from '../../data/mock'

// ─── Demo data ─────────────────────────────────────────────────────────────────

const DEMO_TX = [
  { id: 'TX-1001', project_title: 'React E-Commerce Website',           client: 'CUI Commerce Society',      amount: 55000, status: 'released',       type: 'Project Payment',   created_at: '2026-11-21T16:00:00Z', released_at: '2026-11-21T16:00:00Z', method: 'Bank Transfer', milestone: 'Final Delivery' },
  { id: 'TX-1002', project_title: 'AI Prediction System',               client: 'CS Research Lab',           amount: 42000, status: 'released',       type: 'Project Payment',   created_at: '2026-11-18T10:00:00Z', released_at: '2026-11-18T10:00:00Z', method: 'Mobile Wallet', milestone: 'Model Deployment' },
  { id: 'TX-1003', project_title: 'REST API Development',               client: 'Academic Services Office',  amount: 28000, status: 'held_in_escrow', type: 'Milestone Payment', created_at: '2026-11-16T09:00:00Z', released_at: null,                   method: 'Bank Transfer', milestone: 'Auth Endpoints' },
  { id: 'TX-1004', project_title: 'University Management System',       client: 'University IT Department',  amount: 35000, status: 'held_in_escrow', type: 'Project Payment',   created_at: '2026-11-14T11:00:00Z', released_at: null,                   method: 'Mobile Wallet', milestone: null },
  { id: 'TX-1005', project_title: 'Database Management System',         client: 'University Library',        amount: 32500, status: 'released',       type: 'Project Payment',   created_at: '2026-11-10T14:00:00Z', released_at: '2026-11-10T14:00:00Z', method: 'Bank Transfer', milestone: 'Full Delivery' },
  { id: 'TX-1006', project_title: 'Flask Blog Platform',                client: 'CUI Media Club',            amount: 18000, status: 'refunded',       type: 'Refund',            created_at: '2026-11-05T08:00:00Z', released_at: null,                   method: 'Bank Transfer', milestone: null },
  { id: 'TX-1007', project_title: 'Campus Map Redesign',                client: 'Student Affairs',           amount: 15000, status: 'released',       type: 'Milestone Payment', created_at: '2026-10-28T12:00:00Z', released_at: '2026-10-28T12:00:00Z', method: 'Mobile Wallet', milestone: 'UI Phase' },
  { id: 'TX-1008', project_title: 'Club Membership Form',               client: 'Robotics Club',             amount: 8000,  status: 'released',       type: 'Project Payment',   created_at: '2026-10-15T10:00:00Z', released_at: '2026-10-15T10:00:00Z', method: 'Bank Transfer', milestone: null },
  { id: 'TX-1009', project_title: 'Price Monitoring Application',       client: 'CUI Commerce Society',      amount: 22000, status: 'processing',     type: 'Project Payment',   created_at: '2026-11-20T15:00:00Z', released_at: null,                   method: 'Bank Transfer', milestone: null },
]

const DEMO_WITHDRAWALS = [
  { id: 'WD-001', date: '2026-11-01T10:00:00Z', amount: 30000, method: 'Bank Transfer', status: 'completed' },
  { id: 'WD-002', date: '2026-10-10T09:00:00Z', amount: 20000, method: 'Mobile Wallet', status: 'completed' },
]

// Monthly demo earnings (Jun–Nov 2026)
const MONTHLY = [
  { month: 'Jun', amount: 15000 },
  { month: 'Jul', amount: 23000 },
  { month: 'Aug', amount: 18000 },
  { month: 'Sep', amount: 42000 },
  { month: 'Oct', amount: 35000 },
  { month: 'Nov', amount: 55000 },
]

// ─── helpers ───────────────────────────────────────────────────────────────────

function normalise(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return DEMO_TX
  return raw.map(t => ({ ...t, client: t.client || '—', type: t.type || 'Payment', method: t.method || 'Bank Transfer', milestone: t.milestone || null }))
}

function computeSummary(txList) {
  const released      = txList.filter(t => t.status === 'released').reduce((s, t) => s + t.amount, 0)
  const escrow        = txList.filter(t => t.status === 'held_in_escrow').reduce((s, t) => s + t.amount, 0)
  const processing    = txList.filter(t => t.status === 'processing').reduce((s, t) => s + t.amount, 0)
  const refunded      = txList.filter(t => t.status === 'refunded').reduce((s, t) => s + t.amount, 0)
  const withdrawn_total = DEMO_WITHDRAWALS.filter(w => w.status === 'completed').reduce((s, w) => s + w.amount, 0)
  const available     = Math.max(0, released - withdrawn_total)
  return { total: released + escrow, released, escrow, processing, refunded, available, withdrawn_total }
}

function StatusPill({ status }) {
  const map = {
    released:       'bg-emerald-50 text-ok border-ok/20',
    held_in_escrow: 'bg-amber-50 text-warn border-warn/20',
    processing:     'bg-brand-pale text-brand border-brand/20',
    refunded:       'bg-red-50 text-bad border-bad/20',
    completed:      'bg-emerald-50 text-ok border-ok/20',
    pending:        'bg-amber-50 text-warn border-warn/20',
  }
  const labels = {
    released: 'Released', held_in_escrow: 'In Escrow', processing: 'Processing',
    refunded: 'Refunded', completed: 'Completed', pending: 'Pending',
  }
  return (
    <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold', map[status] ?? 'bg-slate-100 text-muted border-line')}>
      {labels[status] ?? status}
    </span>
  )
}

// ─── Bar chart (pure SVG — no library needed) ──────────────────────────────────

function EarningsChart({ data }) {
  const max = Math.max(...data.map(d => d.amount))
  const BAR_H = 100

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex min-w-[320px] items-end gap-2 px-2" style={{ height: BAR_H + 48 }}>
        {data.map((d, i) => {
          const h = max > 0 ? Math.round((d.amount / max) * BAR_H) : 2
          const isLast = i === data.length - 1
          return (
            <div key={d.month} className="group flex flex-1 flex-col items-center gap-1" title={`${d.month}: ${formatPKR(d.amount)}`}>
              {/* Tooltip */}
              <div className="invisible mb-1 rounded bg-navy px-2 py-0.5 text-[10px] font-semibold text-white group-hover:visible whitespace-nowrap">
                {formatPKR(d.amount)}
              </div>
              {/* Bar */}
              <div
                className={cn('w-full rounded-t-md transition-all', isLast ? 'bg-brand' : 'bg-brand/40 group-hover:bg-brand/70')}
                style={{ height: `${h}px` }}
              />
              {/* Label */}
              <span className="text-[11px] font-semibold text-muted">{d.month}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Withdrawal Modal ──────────────────────────────────────────────────────────

function WithdrawModal({ open, available, onClose, onSubmit }) {
  const [amount,   setAmount]   = useState('')
  const [method,   setMethod]   = useState('Bank Transfer')
  const [account,  setAccount]  = useState('')
  const [confirm,  setConfirm]  = useState(false)
  const [err,      setErr]      = useState({})
  const MIN = 1000

  const validate = () => {
    const x = {}
    if (!amount || Number(amount) <= 0)      x.amount  = 'Enter an amount above zero.'
    if (Number(amount) < MIN)                x.amount  = `Minimum withdrawal is ${formatPKR(MIN)}.`
    if (Number(amount) > available)          x.amount  = `Amount exceeds available balance of ${formatPKR(available)}.`
    if (!account.trim())                     x.account = 'Enter your account details.'
    return x
  }

  const request = e => {
    e.preventDefault()
    const x = validate()
    setErr(x)
    if (Object.keys(x).length) return
    setConfirm(true)
  }

  const finalSubmit = () => {
    setConfirm(false)
    onSubmit({ amount: Number(amount), method, account })
    setAmount(''); setAccount(''); setErr({})
  }

  const inputCls = hasErr => cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20',
    hasErr ? 'border-bad' : 'border-line focus:border-brand'
  )

  return (
    <>
      <Modal open={open && !confirm} onClose={onClose} title="Withdraw Funds"
        footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="withdraw-form">Request Withdrawal</Button></>}>
        <form id="withdraw-form" onSubmit={request} noValidate className="space-y-4">
          <div className="rounded-xl bg-page p-4 text-sm">
            <p className="text-xs text-muted">Available balance</p>
            <p className="text-2xl font-extrabold text-navy">{formatPKR(available)}</p>
            <p className="text-xs text-muted">Minimum withdrawal: {formatPKR(MIN)}</p>
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">Amount (PKR) <span className="text-bad">*</span></label>
            <input type="number" value={amount} onChange={e => { setAmount(e.target.value); setErr({}) }}
              placeholder={`Min. ${MIN.toLocaleString('en-PK')}`} className={inputCls(!!err.amount)} />
            {err.amount && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.amount}</p>}
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">Payment Method</label>
            <div className="grid grid-cols-2 gap-2">
              {['Bank Transfer', 'Mobile Wallet'].map(m => (
                <button key={m} type="button" onClick={() => setMethod(m)}
                  className={cn('rounded-lg border py-2 text-sm font-semibold transition-colors',
                    method === m ? 'border-brand bg-brand text-white' : 'border-line text-muted hover:border-brand hover:text-brand')}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">
              {method === 'Bank Transfer' ? 'Account Number / IBAN' : 'Mobile Number'} <span className="text-bad">*</span>
            </label>
            <input value={account} onChange={e => { setAccount(e.target.value); setErr({}) }}
              placeholder={method === 'Bank Transfer' ? 'PK00XXXX0000000000000000' : '03XX-XXXXXXX'}
              className={inputCls(!!err.account)} />
            {err.account && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.account}</p>}
          </div>

          <p className="rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Demo mode — no real money will be transferred. Do not enter real banking credentials.
          </p>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirm}
        title="Confirm Withdrawal"
        text={`Withdraw ${formatPKR(Number(amount))} via ${method}? This is a demo — no real transfer will occur.`}
        confirmLabel="Confirm Withdrawal"
        onClose={() => setConfirm(false)}
        onConfirm={finalSubmit}
      />
    </>
  )
}

// ─── Transaction Detail Modal ──────────────────────────────────────────────────

function TxDetailModal({ open, tx, onClose }) {
  if (!tx) return null
  const rows = [
    ['Transaction ID',  tx.id],
    ['Project',         tx.project_title || '—'],
    ['Client',          tx.client || '—'],
    ['Amount',          formatPKR(tx.amount)],
    ['Type',            tx.type || '—'],
    ['Status',          null],   // rendered separately
    ['Date',            formatDate(tx.created_at)],
    ['Payment Method',  tx.method || 'Bank Transfer'],
    ['Milestone',       tx.milestone || '—'],
    ...(tx.released_at ? [['Released On', formatDate(tx.released_at)]] : []),
  ]
  return (
    <Modal open={open} onClose={onClose} title="Transaction Details"
      footer={<Button onClick={onClose}>Close</Button>}>
      <dl className="space-y-3 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-start justify-between gap-4 border-b border-line pb-2 last:border-0">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-semibold text-navy">
              {k === 'Status' ? <StatusPill status={tx.status} /> : v}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// EARNINGS PAGE
// Route: /freelancer/earnings
// ─────────────────────────────────────────────────────────────────────────────

export function Earnings() {
  const toast = useToast()
  const { data: serverSummary, loading, error } = useAsync(getEarningsSummary)
  const { data: serverTx } = useAsync(getTransactions)

  const txList = normalise(serverTx)
  const summary = serverSummary && serverSummary.total_earned !== undefined
    ? { ...computeSummary(txList), total: serverSummary.total_earned, released: serverSummary.released, escrow: serverSummary.held_in_escrow }
    : computeSummary(txList)

  const [withdrawals,  setWithdrawals]  = useState(DEMO_WITHDRAWALS)
  const [availBalance, setAvailBalance] = useState(null)   // null = use computed
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [wdTab,        setWdTab]        = useState('transactions')

  const avail = availBalance !== null ? availBalance : summary.available

  const handleWithdraw = ({ amount, method, account: _account }) => {
    setWithdrawals(prev => [{
      id: `WD-${String(prev.length + 3).padStart(3, '0')}`,
      date: new Date().toISOString(),
      amount,
      method,
      status: 'pending',
    }, ...prev])
    setAvailBalance(Math.max(0, avail - amount))
    setWithdrawOpen(false)
    toast(`Withdrawal of ${formatPKR(amount)} requested (demo).`, 'success')
  }

  if (loading) return (
    <div className="animate-rise space-y-5">
      <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0,1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  if (error) return <ErrorState title="Could not load earnings" text={error.message} />

  const statusBreakdown = [
    { label: 'Completed',   value: summary.released,   color: 'bg-ok',   icon: CheckCircle2 },
    { label: 'In Escrow',   value: summary.escrow,     color: 'bg-warn', icon: Clock },
    { label: 'Processing',  value: summary.processing, color: 'bg-brand',icon: ArrowUpRight },
    { label: 'Refunded',    value: summary.refunded,   color: 'bg-bad',  icon: X },
  ]

  return (
    <div className="animate-rise space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Earnings &amp; Payments</h1>
          <p className="mt-1 text-sm text-muted">Track your earnings, pending payments, and transaction history.</p>
        </div>
        <Button onClick={() => setWithdrawOpen(true)}>
          <Banknote className="h-4 w-4" /> Withdraw Funds
        </Button>
      </div>

      {/* Demo notice */}
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-warn/60 bg-amber-50 px-4 py-2 text-xs text-amber-700">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Demo data — earnings shown are illustrative and not real payments.
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand"><TrendingUp className="h-4 w-4" /></span>
            <div><p className="text-xs text-muted">Total Earnings</p><p className="text-xl font-extrabold text-navy">{formatPKR(summary.total)}</p></div>
          </div>
          <p className="mt-1 text-[11px] text-muted">Lifetime (released + escrow)</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-ok"><Wallet className="h-4 w-4" /></span>
            <div><p className="text-xs text-muted">Available Balance</p><p className="text-xl font-extrabold text-navy">{formatPKR(avail)}</p></div>
          </div>
          <p className="mt-1 text-[11px] text-muted">Ready to withdraw</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-warn"><Clock className="h-4 w-4" /></span>
            <div><p className="text-xs text-muted">Pending Payments</p><p className="text-xl font-extrabold text-navy">{formatPKR(summary.escrow + summary.processing)}</p></div>
          </div>
          <p className="mt-1 text-[11px] text-muted">In escrow or processing</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand"><ArrowUpRight className="h-4 w-4" /></span>
            <div><p className="text-xs text-muted">Withdrawn</p><p className="text-xl font-extrabold text-navy">{formatPKR(summary.released - avail)}</p></div>
          </div>
          <p className="mt-1 text-[11px] text-muted">Total withdrawn to date</p>
        </Card>
      </div>

      {/* Chart + Status breakdown */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 font-bold text-navy">Monthly Earnings (Last 6 Months)</h2>
          <EarningsChart data={MONTHLY} />
          <p className="mt-2 text-center text-xs text-muted">Values in PKR · Demo data</p>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-bold text-navy">Payment Breakdown</h2>
          <div className="space-y-3">
            {statusBreakdown.map(s => {
              const Icon = s.icon
              const pct = summary.total > 0 ? Math.round((s.value / summary.total) * 100) : 0
              return (
                <div key={s.label}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5 text-muted"><Icon className="h-3.5 w-3.5" />{s.label}</span>
                    <span className="font-semibold text-navy">{formatPKR(s.value)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={cn('h-full rounded-full transition-all', s.color)} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Tabs: Transactions / Withdrawals */}
      <div>
        <div className="flex gap-1 border-b border-line">
          {['transactions', 'withdrawals'].map(t => (
            <button key={t} onClick={() => setWdTab(t)}
              className={cn('border-b-2 px-4 py-2.5 text-sm font-semibold capitalize transition-colors',
                wdTab === t ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-navy')}>
              {t === 'transactions' ? 'Recent Transactions' : 'Withdrawal Requests'}
            </button>
          ))}
        </div>

        {wdTab === 'transactions' ? (
          <TransactionList txList={txList} />
        ) : (
          <WithdrawalList withdrawals={withdrawals} />
        )}
      </div>

      {/* Withdraw modal */}
      <WithdrawModal open={withdrawOpen} available={avail} onClose={() => setWithdrawOpen(false)} onSubmit={handleWithdraw} />
    </div>
  )
}

// ─── Transaction List (shared by Earnings and Transactions page) ───────────────

function TransactionList({ txList }) {
  const [q,      setQ]      = useState('')
  const [status, setStatus] = useState('all')
  const [sort,   setSort]   = useState('newest')
  const [selTx,  setSelTx]  = useState(null)

  const filtered = useMemo(() => {
    let list = [...txList]
    if (status !== 'all') {
      const map = { completed: 'released', pending: 'held_in_escrow', processing: 'processing', refunded: 'refunded' }
      list = list.filter(t => t.status === (map[status] ?? status))
    }
    if (q.trim()) {
      const lq = q.toLowerCase()
      list = list.filter(t => t.project_title?.toLowerCase().includes(lq) || t.id?.toLowerCase().includes(lq) || t.client?.toLowerCase().includes(lq))
    }
    if (sort === 'oldest')      list.sort((a, b) => a.created_at.localeCompare(b.created_at))
    else if (sort === 'high')   list.sort((a, b) => b.amount - a.amount)
    else if (sort === 'low')    list.sort((a, b) => a.amount - b.amount)
    else                        list.sort((a, b) => b.created_at.localeCompare(a.created_at))
    return list
  }, [txList, q, status, sort])

  const selectCls = 'h-9 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none'

  return (
    <div className="mt-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search transactions…"
            className="h-9 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-brand focus:outline-none" />
          {q && <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-navy"><X className="h-3.5 w-3.5" /></button>}
        </div>

        <div className="flex gap-1">
          {[['all', 'All'], ['completed', 'Completed'], ['pending', 'Pending'], ['processing', 'Processing'], ['refunded', 'Refunded']].map(([v, l]) => (
            <button key={v} onClick={() => setStatus(v)}
              className={cn('rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                status === v ? 'bg-brand text-white' : 'text-muted hover:bg-brand-pale hover:text-navy')}>
              {l}
            </button>
          ))}
        </div>

        <select value={sort} onChange={e => setSort(e.target.value)} className={selectCls}>
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="high">Highest Amount</option>
          <option value="low">Lowest Amount</option>
        </select>
      </div>

      {/* Count */}
      <p className="text-sm text-muted"><strong className="text-navy">{filtered.length}</strong> transaction{filtered.length !== 1 ? 's' : ''}</p>

      {/* List */}
      {!filtered.length ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white py-10 text-center">
          <DollarSign className="mb-2 h-7 w-7 text-muted/40" />
          <p className="font-semibold text-navy">No transactions found</p>
          <p className="mt-0.5 text-sm text-muted">Try a different filter or search term.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  {['ID', 'Project', 'Client', 'Date', 'Amount', 'Type', 'Status', ''].map(h => (
                    <th key={h} className="bg-page px-4 py-3 text-xs font-semibold text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="border-b border-line last:border-0 hover:bg-page transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-muted">{t.id}</td>
                    <td className="px-4 py-3 font-semibold text-navy">{t.project_title || '—'}</td>
                    <td className="px-4 py-3 text-muted">{t.client || '—'}</td>
                    <td className="px-4 py-3 text-muted whitespace-nowrap">{formatDate(t.created_at)}</td>
                    <td className="px-4 py-3 font-bold text-navy whitespace-nowrap">{formatPKR(t.amount)}</td>
                    <td className="px-4 py-3 text-muted">{t.type}</td>
                    <td className="px-4 py-3"><StatusPill status={t.status} /></td>
                    <td className="px-4 py-3">
                      <button onClick={() => setSelTx(t)} className="text-xs font-semibold text-brand hover:underline">Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TxDetailModal open={!!selTx} tx={selTx} onClose={() => setSelTx(null)} />
    </div>
  )
}

// ─── Withdrawal list ───────────────────────────────────────────────────────────

function WithdrawalList({ withdrawals }) {
  if (!withdrawals.length) return (
    <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-line bg-white py-10 text-center">
      <Banknote className="mb-2 h-7 w-7 text-muted/40" />
      <p className="font-semibold text-navy">No withdrawal requests</p>
      <p className="mt-0.5 text-sm text-muted">Your withdrawal requests will appear here.</p>
    </div>
  )
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px] text-left text-sm">
          <thead>
            <tr className="border-b border-line">
              {['Request ID', 'Date', 'Amount', 'Method', 'Status'].map(h => (
                <th key={h} className="bg-page px-4 py-3 text-xs font-semibold text-muted">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {withdrawals.map(w => (
              <tr key={w.id} className="border-b border-line last:border-0 hover:bg-page transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-muted">{w.id}</td>
                <td className="px-4 py-3 text-muted whitespace-nowrap">{formatDate(w.date)}</td>
                <td className="px-4 py-3 font-bold text-navy">{formatPKR(w.amount)}</td>
                <td className="px-4 py-3 text-muted">{w.method}</td>
                <td className="px-4 py-3"><StatusPill status={w.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// TRANSACTIONS PAGE
// Route: /freelancer/transactions
// ─────────────────────────────────────────────────────────────────────────────

export function Transactions() {
  const { data: serverTx, loading, error, reload } = useAsync(getTransactions)
  const txList = normalise(serverTx)

  if (loading) return (
    <div className="animate-rise space-y-4">
      <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
      {[0,1,2,3].map(i => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />)}
    </div>
  )

  if (error) return <ErrorState title="Could not load transactions" text={error.message} onRetry={reload} />

  return (
    <div className="animate-rise space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Transactions</h1>
        <p className="mt-1 text-sm text-muted">Your complete payment transaction history.</p>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-warn/60 bg-amber-50 px-4 py-2 text-xs text-amber-700">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Demo data — transactions shown are illustrative sample records.
      </div>
      <TransactionList txList={txList} />
    </div>
  )
}

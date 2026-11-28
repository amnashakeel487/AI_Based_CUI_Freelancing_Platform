/**
 * Client Payments & Transactions service.
 * All endpoints are read-only — no payment mutation is exposed.
 */
import { get } from './api'

/** Payment summary: totals and 10 most recent transactions. */
export async function getPaymentSummary() {
  return get('/client/payments/summary')
}

/**
 * Paginated transaction list.
 * @param {{ status?, sort?, page?, page_size? }} params
 */
export async function getClientTransactions(params = {}) {
  const qs = new URLSearchParams()
  if (params.status)    qs.set('status',    params.status)
  if (params.sort)      qs.set('sort',      params.sort)
  if (params.page)      qs.set('page',      params.page)
  if (params.page_size) qs.set('page_size', params.page_size)
  const query = qs.toString()
  return get(`/client/payments/transactions${query ? `?${query}` : ''}`)
}

/** Single transaction detail. */
export async function getClientTransaction(id) {
  return get(`/client/payments/transactions/${id}`)
}

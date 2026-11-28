/**
 * Bids (proposals) service.
 */
import { get, post, put, patch } from './api'

/**
 * Submit a new proposal.
 * @param {{ project_id, cover_letter, amount, delivery_days, portfolio_item_id? }} data
 */
export async function createBid(data) {
  return post('/bids/', data)
}

/**
 * List all my proposals, optionally filtered by status.
 * @param {string} [bidStatus]  pending | accepted | rejected | withdrawn
 */
export async function getMyBids(bidStatus) {
  const qs = bidStatus ? `?status=${encodeURIComponent(bidStatus)}` : ''
  return get(`/bids/${qs}`)
}

/**
 * Get a single proposal by ID.
 * @param {string} id
 */
export async function getBid(id) {
  return get(`/bids/${id}`)
}

/**
 * Edit a pending proposal.
 * @param {string} id
 * @param {object} data
 */
export async function updateBid(id, data) {
  return put(`/bids/${id}`, data)
}

/**
 * Withdraw a pending proposal.
 * @param {string} id
 */
export async function withdrawBid(id) {
  return post(`/bids/${id}/withdraw`, {})
}

// ── Client ────────────────────────────────────────────────────────────────────

/**
 * Fetch all proposals received for the authenticated client's projects.
 * Ownership enforced server-side — no client_id sent in request.
 * @param {{ project_id?, status?, q?, sort?, page?, page_size? }} params
 */
export async function getProposalsForClient(params = {}) {
  const qs = new URLSearchParams()
  if (params.project_id) qs.set('project_id', params.project_id)
  if (params.status)     qs.set('status',     params.status)
  if (params.q)          qs.set('q',          params.q)
  if (params.sort)       qs.set('sort',       params.sort)
  if (params.page)       qs.set('page',       params.page)
  if (params.page_size)  qs.set('page_size',  params.page_size)
  const query = qs.toString()
  return get(`/bids/for-client${query ? `?${query}` : ''}`)
}

/**
 * Client accepts or rejects a proposal.
 * @param {string} bidId
 * @param {{ decision: 'accepted'|'rejected', client_response?: string }} data
 */
export async function decideOnProposal(bidId, data) {
  return patch(`/bids/${bidId}/decision`, data)
}

/**
 * Fetch hired freelancers (accepted proposals) for the authenticated client.
 * @param {{ search?, project_status?, sort?, page?, page_size? }} params
 */
export async function getHiredFreelancers(params = {}) {
  const qs = new URLSearchParams()
  if (params.search)         qs.set('search',         params.search)
  if (params.project_status) qs.set('project_status', params.project_status)
  if (params.sort)           qs.set('sort',           params.sort)
  if (params.page)           qs.set('page',           params.page)
  if (params.page_size)      qs.set('page_size',      params.page_size)
  const query = qs.toString()
  return get(`/client/hired-freelancers/${query ? `?${query}` : ''}`)
}

/**
 * User discovery service — public client profiles.
 * Freelancer discovery is in freelancerDiscoveryService.js (unchanged).
 */
import { get } from './api'

/**
 * Fetch a paginated list of public client profiles.
 * The calling user is excluded server-side.
 * @param {{ search?, sort?, page?, page_size? }} params
 */
export async function getPublicClients(params = {}) {
  const qs = new URLSearchParams()
  if (params.search)    qs.set('search',    params.search)
  if (params.sort)      qs.set('sort',      params.sort)
  if (params.page)      qs.set('page',      params.page)
  if (params.page_size) qs.set('page_size', params.page_size)
  const query = qs.toString()
  return get(`/users/clients/${query ? `?${query}` : ''}`)
}

/**
 * Fetch a single client's public profile.
 * @param {string} userId
 */
export async function getPublicClientProfile(userId) {
  return get(`/users/clients/${userId}`)
}

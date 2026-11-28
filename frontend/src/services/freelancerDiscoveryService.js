/**
 * Freelancer discovery service — client-facing.
 * Calls GET /api/v1/client/freelancers (authenticated, any role).
 */
import { get } from './api'

/**
 * Search and filter approved freelancers.
 * @param {{ search?, skill?, experience_level?, availability?, sort?, page?, page_size? }} params
 * @returns {{ items, total, page, page_size, pages }}
 */
export async function searchFreelancers(params = {}) {
  const qs = new URLSearchParams()
  if (params.search)           qs.set('search',           params.search)
  if (params.skill)            qs.set('skill',            params.skill)
  if (params.experience_level) qs.set('experience_level', params.experience_level)
  if (params.availability)     qs.set('availability',     params.availability)
  if (params.sort)             qs.set('sort',             params.sort)
  if (params.page)             qs.set('page',             params.page)
  if (params.page_size)        qs.set('page_size',        params.page_size)
  const query = qs.toString()
  return get(`/client/freelancers/${query ? `?${query}` : ''}`)
}

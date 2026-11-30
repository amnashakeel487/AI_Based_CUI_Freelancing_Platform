/**
 * Projects service — browse, detail, save/unsave, categories, client project management.
 */
import { get, post, patch, del } from './api'

// ── Shared / Freelancer ───────────────────────────────────────────────────────

/**
 * Fetch open projects with server-side filtering and pagination (freelancer browse).
 */
export async function getProjects(params = {}) {
  const qs = new URLSearchParams()
  if (params.q)              qs.set('q',              params.q)
  if (params.category)       qs.set('category',       params.category)
  if (params.skill)          qs.set('skill',          params.skill)
  if (params.min_budget)     qs.set('min_budget',     params.min_budget)
  if (params.deadline_before) qs.set('deadline_before', params.deadline_before)
  if (params.project_type)   qs.set('project_type',   params.project_type)
  if (params.sort)           qs.set('sort',           params.sort)
  if (params.page)           qs.set('page',           params.page)
  if (params.page_size)      qs.set('page_size',      params.page_size)
  const query = qs.toString()
  return get(`/projects/${query ? `?${query}` : ''}`)
}

/** Fetch a single project by ID. */
export async function getProject(id) {
  return get(`/projects/${id}`)
}

/** Fetch all project categories. */
export async function getCategories() {
  return get('/projects/categories')
}

/** Fetch AI-ranked project recommendations for the current freelancer. */
export async function getRecommendations(params = {}) {
  const qs = new URLSearchParams()
  if (params.category) qs.set('category', params.category)
  if (params.sort)     qs.set('sort',     params.sort)
  const query = qs.toString()
  return get(`/recommendations/projects${query ? `?${query}` : ''}`)
}

/** Bookmark a project (freelancer). */
export async function saveProject(projectId) {
  return post(`/projects/${projectId}/save`, {})
}

/** Remove a bookmark (freelancer). */
export async function unsaveProject(projectId) {
  return del(`/projects/${projectId}/save`)
}

// ── Client ────────────────────────────────────────────────────────────────────

/**
 * Create a new project (client only).
 * @param {{ title, description, category, skills, requirements, experience_level,
 *            project_type, budget_min, budget_max, deadline }} data
 * @returns {{ id: string }}
 */
export async function createProject(data) {
  return post('/projects/', data)
}

/**
 * Upload an optional project requirements document (PDF, DOC, DOCX, TXT, or image, max 10 MB).
 * @param {File} file
 * @returns {Promise<{ name: string, path: string, download_url: string|null }>}
 */
export async function uploadProjectRequirementDoc(file) {
  const MAX_BYTES = 10 * 1024 * 1024
  if (file.size > MAX_BYTES) {
    throw new Error('Requirements document must be smaller than 10 MB.')
  }
  const { upload_url, path, download_url } = await post(
    `/projects/requirements-upload-url?filename=${encodeURIComponent(file.name)}`,
    {}
  )
  const resp = await fetch(upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  })
  if (!resp.ok) {
    throw new Error('Failed to upload requirements document.')
  }
  return { name: file.name, path, download_url }
}

/**
 * Fetch all projects posted by the authenticated client.
 * Ownership is enforced server-side — no client_id is sent in the request.
 * @param {{ q?, status?, category?, sort?, page?, page_size? }} params
 * @returns {{ items, total, page, page_size, pages }}
 */
export async function getMyClientProjects(params = {}) {
  const qs = new URLSearchParams()
  if (params.q)         qs.set('q',        params.q)
  if (params.status)    qs.set('status',   params.status)
  if (params.category)  qs.set('category', params.category)
  if (params.sort)      qs.set('sort',     params.sort)
  if (params.page)      qs.set('page',     params.page)
  if (params.page_size) qs.set('page_size', params.page_size)
  const query = qs.toString()
  return get(`/projects/mine${query ? `?${query}` : ''}`)
}

/**
 * Cancel a client's own open project.
 * @param {string} projectId
 * @returns {ProjectListItem}
 */
export async function cancelProject(projectId) {
  return patch(`/projects/${projectId}/status`, { status: 'cancelled' })
}

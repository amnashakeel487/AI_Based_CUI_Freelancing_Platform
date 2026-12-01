/**
 * API client for backend requests.
 * Automatically adds authentication token and handles errors.
 */
import { supabase } from '../lib/supabase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

class APIError extends Error {
  constructor(message, code, status) {
    super(message)
    this.name = 'APIError'
    this.code = code
    this.status = status
  }
}

/**
 * Short-TTL cache for GET requests.
 * Sidebar navigation between already-visited pages re-renders the page,
 * which re-fires its useAsync fetches. Serving a <20s-old response makes
 * back-and-forth navigation instant while still giving fresh data on
 * first visit. Any mutation (POST/PUT/DELETE) clears the whole cache so
 * post-mutation reloads always see fresh server state.
 */
const GET_CACHE_TTL = 20_000
const getCache = new Map()

function cacheKey(endpoint) { return `GET ${endpoint}` }

export function clearApiCache() { getCache.clear() }

function isCacheable(method) { return !method || method === 'GET' }

/**
 * Make an authenticated API request.
 * Times out after 10 seconds to prevent infinite loading.
 */
export async function apiRequest(endpoint, options = {}) {
  const method = options.method || 'GET'

  // Serve a fresh-enough cached GET response (navigating back to a page)
  if (isCacheable(method)) {
    const hit = getCache.get(cacheKey(endpoint))
    if (hit && hit.expires > Date.now()) return hit.data
    if (hit) getCache.delete(cacheKey(endpoint))
  }

  // Mutations invalidate every cached GET so reloads see server state
  if (!isCacheable(method)) clearApiCache()

  // Get current session token
  const { data: { session } } = await supabase.auth.getSession()

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`
  }

  const config = { ...options, headers }

  // 30-second timeout — Supabase Tokyo region can be slow from Pakistan
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30000)

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...config,
      signal: controller.signal,
    })
    clearTimeout(timeout)

    const contentType = response.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
      if (!response.ok) throw new APIError('An error occurred', 'NETWORK_ERROR', response.status)
      if (isCacheable(method)) getCache.set(cacheKey(endpoint), { expires: Date.now() + GET_CACHE_TTL, data: null })
      return null
    }

    const data = await response.json()
    if (!response.ok) {
      let message = 'An error occurred'
      if (typeof data.detail === 'string') {
        message = data.detail
      } else if (Array.isArray(data.detail)) {
        message = data.detail
          .map((d) => (typeof d === 'string' ? d : d?.msg || JSON.stringify(d)))
          .join(', ') || message
      } else if (data.detail && typeof data.detail === 'object') {
        message = data.detail.detail || data.detail.message || JSON.stringify(data.detail)
      } else if (typeof data.message === 'string') {
        message = data.message
      }
      const code =
        data.code ||
        (data.detail && typeof data.detail === 'object' && !Array.isArray(data.detail)
          ? data.detail.code
          : null) ||
        'UNKNOWN_ERROR'
      
      // Handle authentication errors - sign out and redirect to login
      if (response.status === 401 || response.status === 403) {
        console.warn('Authentication error detected - signing out')
        await supabase.auth.signOut()
        // Clear any cached data
        clearApiCache()
        // Redirect to login if not already there
        if (!window.location.pathname.includes('/login') && 
            !window.location.pathname.includes('/register') &&
            !window.location.pathname.includes('/role')) {
          window.location.href = '/login'
        }
      }
      
      throw new APIError(message, code, response.status)
    }
    if (isCacheable(method)) getCache.set(cacheKey(endpoint), { expires: Date.now() + GET_CACHE_TTL, data })
    return data
  } catch (error) {
    clearTimeout(timeout)
    if (error.name === 'AbortError') {
      throw new APIError('Request timed out. Is the backend running?', 'TIMEOUT', 0)
    }
    if (error instanceof APIError) throw error
    throw new APIError(error.message || 'Network error', 'NETWORK_ERROR', 0)
  }
}

/**
 * GET request
 * @param {object} opts  `{ force: true }` bypasses the GET cache (used by reload)
 */
export async function get(endpoint, opts = {}) {
  if (opts.force) {
    getCache.delete(cacheKey(endpoint))
  }
  return apiRequest(endpoint, { method: 'GET', ...opts })
}

/**
 * POST request
 */
export async function post(endpoint, data) {
  return apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * PUT request
 */
export async function put(endpoint, data) {
  return apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

/**
 * PATCH request
 */
export async function patch(endpoint, data) {
  return apiRequest(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

/**
 * DELETE request
 */
export async function del(endpoint) {
  return apiRequest(endpoint, { method: 'DELETE' })
}

export { APIError }

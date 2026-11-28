/**
 * Client Help & Support service.
 * Reuses the existing complaints table via dedicated client endpoints.
 */
import { get, post } from './api'

/** List all support requests submitted by the authenticated client. */
export async function getClientSupportRequests() {
  return get('/complaints/client')
}

/**
 * Submit a new support request.
 * @param {{ subject: string, description: string, category?: string, project_id?: string }} data
 */
export async function createClientSupportRequest(data) {
  return post('/complaints/client', data)
}

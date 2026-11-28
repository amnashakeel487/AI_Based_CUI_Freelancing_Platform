/**
 * Client Reviews & Ratings service.
 * All reads and the single write for client-submitted reviews.
 */
import { get, post } from './api'

/** Summary: total submitted, avg rating given, freelancers reviewed. */
export async function getClientReviewSummary() {
  return get('/reviews/client/summary')
}

/** Completed projects the client has not yet reviewed. */
export async function getReviewableProjects() {
  return get('/reviews/client/reviewable')
}

/** All reviews already submitted by the client. */
export async function getClientSubmittedReviews() {
  return get('/reviews/client/submitted')
}

/**
 * Submit a review for a completed project.
 * @param {{ project_id: string, rating: number, comment?: string }} data
 */
export async function submitReview(data) {
  return post('/reviews/', data)
}

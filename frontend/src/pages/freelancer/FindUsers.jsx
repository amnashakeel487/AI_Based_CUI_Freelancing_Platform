/**
 * Freelancer-side Find Users — /freelancer/find-users
 * Thin wrapper that sets viewerRole="freelancer" on the shared FindUsers page.
 */
import FindUsers from '../shared/FindUsers'
export default function FreelancerFindUsers() {
  return <FindUsers viewerRole="freelancer" />
}

/**
 * Client-side Find Users — /client/find-users
 * Thin wrapper that sets viewerRole="client" on the shared FindUsers page.
 */
import FindUsers from '../shared/FindUsers'
export default function ClientFindUsers() {
  return <FindUsers viewerRole="client" />
}

/**
 * Client Messages — /client/messages
 *
 * Reuses the existing shared Messages page component.
 * The backend GET /messages/conversations now accepts any authenticated user
 * (changed from require_approved_freelancer to get_current_user during the
 * project messaging integration task), so clients can list and use their
 * project conversations via the same page.
 */
export { default } from '../freelancer/Messages'

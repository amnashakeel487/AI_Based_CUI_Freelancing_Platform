/**
 * Messages service — conversations and messages via API.
 * Realtime subscriptions are handled in the page component via supabase client.
 */
import { get, post } from './api'

/** List all conversations for the current user. */
export async function getConversations() {
  return get('/messages/conversations')
}

/** Get all messages in a conversation. */
export async function getMessages(conversationId) {
  return get(`/messages/conversations/${conversationId}/messages`)
}

/** Send a message in a conversation. */
export async function sendMessage(conversationId, body) {
  return post(`/messages/conversations/${conversationId}/messages`, { body })
}

/** Mark all messages from the other party as read. */
export async function markConversationRead(conversationId) {
  return post(`/messages/conversations/${conversationId}/read`, {})
}

/**
 * Get the conversation for a project (creates it if it doesn't exist).
 * Both the project-owning client and the accepted freelancer may call this.
 * @param {string} projectId
 * @returns {ConversationItem}
 */
export async function getOrCreateProjectConversation(projectId) {
  return post(`/messages/conversations/for-project/${projectId}`, {})
}

/**
 * Get or create a direct (non-project) conversation with another user.
 * Works for all role combinations: Client↔Freelancer, Client↔Client, FL↔FL.
 * @param {string} otherUserId  UUID of the other participant
 * @returns {ConversationItem}
 */
export async function createDirectConversation(otherUserId) {
  return post('/messages/conversations/direct', { other_user_id: otherUserId })
}

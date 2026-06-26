import api from './api';

/**
 * GET /api/v1/conversations
 * Returns: ConversationSummaryDto[]
 * { username, displayName, profilePictureUrl, lastMessage, lastMessageTime, online }
 */
export async function getConversations() {
  const { data } = await api.get('/api/v1/conversations');
  return data;
}

/**
 * GET /api/v1/messages/{username}
 * Returns: MessageDto[] (ordered by sentAt ASC)
 * { senderUsername, recipientUsername, message, timestamp, chatType }
 */
export async function getMessages(username) {
  const { data } = await api.get(`/api/v1/messages/${encodeURIComponent(username)}`);
  return data;
}

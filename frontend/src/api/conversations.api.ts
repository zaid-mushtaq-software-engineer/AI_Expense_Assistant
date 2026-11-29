import type {
  ConversationDetailResponse,
  ConversationSummaryResponse,
  MessageResponse,
  PageResponse,
} from '../types/api'
import { apiGet } from './client'

export function listConversations(page = 0, size = 50): Promise<PageResponse<ConversationSummaryResponse>> {
  return apiGet('/conversations', { page, size })
}

export function getConversation(id: number): Promise<ConversationDetailResponse> {
  return apiGet(`/conversations/${id}`)
}

export function listConversationMessages(
  id: number,
  page = 0,
  size = 50,
): Promise<PageResponse<MessageResponse>> {
  return apiGet(`/conversations/${id}/messages`, { page, size })
}
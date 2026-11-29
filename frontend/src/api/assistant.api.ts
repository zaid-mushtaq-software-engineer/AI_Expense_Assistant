import type { ActionResultResponse, ChatRequest, ChatResponse } from '../types/api'
import { apiPost } from './client'

export function postChat(body: ChatRequest): Promise<ChatResponse> {
  return apiPost('/assistant/chat', body)
}

export function confirmAssistantAction(actionId: string): Promise<ActionResultResponse> {
  return apiPost(`/assistant/actions/${actionId}/confirm`, {})
}

export function cancelAssistantAction(actionId: string): Promise<ActionResultResponse> {
  return apiPost(`/assistant/actions/${actionId}/cancel`, {})
}
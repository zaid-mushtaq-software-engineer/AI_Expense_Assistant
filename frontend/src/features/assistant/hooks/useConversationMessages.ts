import { useQuery } from '@tanstack/react-query'
import { listConversationMessages } from '../../../api/conversations.api'
import { ApiError } from '../../../api/client'
import { queryKeys } from '../../../api/queryKeys'

export function useConversationMessages(conversationId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.conversationMessages(conversationId ?? 0, 0, 50),
    queryFn: () => listConversationMessages(conversationId!, 0, 50),
    enabled: conversationId != null,
    retry: (count, error) => {
      if (error instanceof ApiError && (error.status === 404 || error.status === 401)) return false
      return count < 1
    },
  })
}
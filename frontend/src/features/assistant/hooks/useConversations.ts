import { useQuery } from '@tanstack/react-query'
import { listConversations } from '../../../api/conversations.api'
import { queryKeys } from '../../../api/queryKeys'

export function useConversations() {
  return useQuery({
    queryKey: queryKeys.conversations(0, 50),
    queryFn: () => listConversations(0, 50),
  })
}
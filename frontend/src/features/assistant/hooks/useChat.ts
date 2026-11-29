import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { postChat } from '../../../api/assistant.api'
import { listConversationMessages } from '../../../api/conversations.api'
import { ApiError } from '../../../api/client'
import { invalidateExpensesAndAnalytics } from '../../../api/invalidateCaches'
import { queryKeys } from '../../../api/queryKeys'
import type { MessageResponse, PendingActionResponse } from '../../../types/api'
import { shouldInvalidateCachesForTools } from '../../../utils/toolLabels'

interface UseChatOptions {
  conversationId: number | undefined
  setMessages: React.Dispatch<React.SetStateAction<MessageResponse[]>>
  onNewConversation: (id: number) => void
  setPendingAction: (action: PendingActionResponse | null) => void
  onTitle?: (title: string) => void
}

export function useChat({
  conversationId,
  setMessages,
  onNewConversation,
  setPendingAction,
  onTitle,
}: UseChatOptions) {
  const queryClient = useQueryClient()
  const [retryMessage, setRetryMessage] = useState<string | null>(null)
  const [chatError, setChatError] = useState<string | null>(null)
  const [isAiUnavailable, setIsAiUnavailable] = useState(false)

  const mutation = useMutation({
    mutationFn: postChat,
    onSuccess: async (data) => {
      setChatError(null)
      setIsAiUnavailable(false)
      setRetryMessage(null)
      onTitle?.(data.conversationTitle)

      if (!conversationId) {
        onNewConversation(data.conversationId)
      }

      setMessages((prev) => {
        const withoutOptimistic = prev.filter((m) => m.id >= 0)
        const last = withoutOptimistic[withoutOptimistic.length - 1]
        if (last?.id === data.userMessage.id) {
          return [...withoutOptimistic, data.assistantMessage]
        }
        return [...withoutOptimistic, data.userMessage, data.assistantMessage]
      })

      setPendingAction(data.pendingAction ?? null)

      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
      if (shouldInvalidateCachesForTools(data.assistantMessage.toolsUsed)) {
        await invalidateExpensesAndAnalytics(queryClient)
      }
    },
    onError: async (error: unknown, variables) => {
      setMessages((prev) => prev.filter((m) => m.id >= 0))

      if (conversationId != null) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.conversationMessages(conversationId, 0, 50),
        })
        try {
          const page = await listConversationMessages(conversationId, 0, 50)
          setMessages(page.content)
        } catch {
          // keep cleared optimistic state
        }
      }

      if (error instanceof ApiError) {
        if (error.body.error === 'AI_UNAVAILABLE') {
          setIsAiUnavailable(true)
          setChatError('The assistant is temporarily unavailable. Please try again.')
          setRetryMessage(variables.message)
          return
        }
        if (error.body.error === 'RATE_LIMIT_EXCEEDED') {
          setChatError('Too many requests. Please wait a moment and try again.')
          return
        }
        setChatError('Something went wrong. Please try again.')
      } else {
        setChatError('Something went wrong. Please try again.')
      }
      setIsAiUnavailable(false)
    },
  })

  const sendMessage = useCallback(
    (text: string, options?: { skipOptimistic?: boolean }) => {
      const trimmed = text.trim()
      if (!trimmed || mutation.isPending) return

      setChatError(null)
      setIsAiUnavailable(false)

      if (!options?.skipOptimistic) {
        const optimistic: MessageResponse = {
          id: -Date.now(),
          role: 'USER',
          content: trimmed,
          createdAt: new Date().toISOString(),
          toolsUsed: [],
        }
        setMessages((prev) => [...prev, optimistic])
      }

      mutation.mutate({
        message: trimmed,
        conversationId,
      })
    },
    [conversationId, mutation, setMessages],
  )

  const retryLast = useCallback(() => {
    if (retryMessage) {
      sendMessage(retryMessage, { skipOptimistic: true })
    }
  }, [retryMessage, sendMessage])

  return {
    sendMessage,
    retryLast,
    isSending: mutation.isPending,
    chatError,
    isAiUnavailable,
    clearError: () => {
      setChatError(null)
      setIsAiUnavailable(false)
    },
  }
}
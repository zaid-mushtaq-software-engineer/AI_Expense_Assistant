import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getConversation } from '../../../api/conversations.api'
import { ApiError } from '../../../api/client'
import { queryKeys } from '../../../api/queryKeys'
import type { MessageResponse, PendingActionResponse } from '../../../types/api'
import { useChat } from './useChat'
import { useConversationMessages } from './useConversationMessages'

interface UseAssistantConversationOptions {
  conversationId: number | undefined
  /** When set, invalid ids redirect to /assistant or /login */
  redirectOnInvalid?: boolean
  /** Panel mode: updates conversation id without router */
  onConversationIdChange?: (id: number) => void
}

export function useAssistantConversation({
  conversationId,
  redirectOnInvalid = false,
  onConversationIdChange,
}: UseAssistantConversationOptions) {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<MessageResponse[]>([])
  const [title, setTitle] = useState('New chat')
  const [pendingAction, setPendingAction] = useState<PendingActionResponse | null>(null)
  const [historySynced, setHistorySynced] = useState(false)
  const prevConversationIdRef = useRef<number | undefined>(undefined)

  const historyQuery = useConversationMessages(conversationId)
  const detailQuery = useQuery({
    queryKey: queryKeys.conversation(conversationId ?? 0),
    queryFn: () => getConversation(conversationId!),
    enabled: conversationId != null,
    retry: (count, error) => {
      if (error instanceof ApiError && (error.status === 404 || error.status === 401)) return false
      return count < 1
    },
  })

  useEffect(() => {
    const previous = prevConversationIdRef.current
    prevConversationIdRef.current = conversationId

    setMessages([])
    setHistorySynced(false)
    setTitle(conversationId ? 'Loading…' : 'New chat')

    // Keep pending confirm UI when id is assigned after the first message (slide-over or /assistant → /assistant/:id)
    const bootstrapNewConversation = previous === undefined && conversationId !== undefined
    if (!bootstrapNewConversation) {
      setPendingAction(null)
    }
  }, [conversationId])

  useEffect(() => {
    const err = historyQuery.error ?? detailQuery.error
    if (err instanceof ApiError && (err.status === 404 || err.status === 401)) {
      if (redirectOnInvalid) {
        navigate(err.status === 401 ? '/login' : '/assistant', { replace: true })
      }
    }
  }, [historyQuery.error, detailQuery.error, navigate, redirectOnInvalid])

  useEffect(() => {
    if (detailQuery.data) {
      setTitle(detailQuery.data.title)
    }
  }, [detailQuery.data])

  useEffect(() => {
    if (!conversationId || !historyQuery.data || historySynced) return
    setMessages(historyQuery.data.content)
    setHistorySynced(true)
  }, [conversationId, historyQuery.data, historySynced])

  const { sendMessage, retryLast, isSending, chatError, isAiUnavailable, clearError } = useChat({
    conversationId,
    setMessages,
    onNewConversation: (id) => {
      onConversationIdChange?.(id)
      if (redirectOnInvalid) {
        navigate(`/assistant/${id}`, { replace: true })
      }
    },
    setPendingAction,
    onTitle: setTitle,
  })

  const onSend = (text: string) => {
    clearError()
    sendMessage(text)
  }

  const appendAssistantResult = (message: MessageResponse) => {
    setMessages((prev) => [...prev, message])
    setPendingAction(null)
  }

  return {
    messages,
    title,
    pendingAction,
    historyQuery,
    sendMessage: onSend,
    retryLast,
    isSending,
    chatError,
    isAiUnavailable,
    clearError,
    appendAssistantResult,
    setPendingAction,
  }
}
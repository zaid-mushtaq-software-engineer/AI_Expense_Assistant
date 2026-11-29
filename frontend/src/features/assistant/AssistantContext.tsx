import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

interface AssistantContextValue {
  isOpen: boolean
  conversationId: number | undefined
  openNew: () => void
  openConversation: (id: number) => void
  close: () => void
  toggle: () => void
}

const AssistantContext = createContext<AssistantContextValue | null>(null)

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [conversationId, setConversationId] = useState<number | undefined>(undefined)

  const openNew = useCallback(() => {
    setConversationId(undefined)
    setIsOpen(true)
  }, [])

  const openConversation = useCallback((id: number) => {
    setConversationId(id)
    setIsOpen(true)
  }, [])

  const close = useCallback(() => {
    setIsOpen(false)
  }, [])

  const toggle = useCallback(() => {
    setIsOpen((o) => !o)
  }, [])

  const value = useMemo(
    () => ({ isOpen, conversationId, openNew, openConversation, close, toggle }),
    [isOpen, conversationId, openNew, openConversation, close, toggle],
  )

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
}

export function useAssistant() {
  const ctx = useContext(AssistantContext)
  if (!ctx) throw new Error('useAssistant must be used within AssistantProvider')
  return ctx
}
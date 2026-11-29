import { useEffect } from 'react'
import { useAssistant } from './AssistantContext'
import { ChatPane } from './ChatPane'
import { ConversationList } from './ConversationList'
import styles from './AssistantSlideOver.module.css'

export function AssistantSlideOver() {
  const { isOpen, conversationId, close, openConversation, openNew } = useAssistant()

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, close])

  if (!isOpen) return null

  return (
    <>
      <div className={styles.backdrop} role="presentation" onClick={close} />
      <aside className={styles.panel} aria-label="AI assistant">
        <div className={styles.shell}>
          <ConversationList
            mode="panel"
            activeId={conversationId}
            className={styles.historyRail}
            onSelect={(id) => openConversation(id)}
            onNewChat={() => openNew()}
          />
          <ChatPane
            conversationId={conversationId}
            onConversationIdChange={openConversation}
            compact
            onClose={close}
          />
        </div>
      </aside>
    </>
  )
}
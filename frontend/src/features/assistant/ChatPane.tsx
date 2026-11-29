import { ErrorBanner } from '../../components/ErrorBanner'
import { IconSparkles } from '../../components/icons/Icons'
import { ASSISTANT_SUGGESTIONS } from './assistantSuggestions'
import { ChatInput } from './ChatInput'
import { MessageList } from './MessageList'
import { PendingActionCard } from './PendingActionCard'
import { useAssistantConversation } from './hooks/useAssistantConversation'
import styles from './ChatPane.module.css'

interface ChatPaneProps {
  conversationId: number | undefined
  onConversationIdChange?: (id: number) => void
  redirectOnInvalid?: boolean
  compact?: boolean
  onClose?: () => void
}

export function ChatPane({
  conversationId,
  onConversationIdChange,
  redirectOnInvalid = false,
  compact = false,
  onClose,
}: ChatPaneProps) {
  const {
    messages,
    title,
    pendingAction,
    historyQuery,
    sendMessage,
    retryLast,
    isSending,
    chatError,
    isAiUnavailable,
    appendAssistantResult,
    setPendingAction,
  } = useAssistantConversation({
    conversationId,
    redirectOnInvalid,
    onConversationIdChange,
  })

  return (
    <div className={`${styles.pane} ${compact ? styles.compact : ''}`}>
      <header className={`${styles.head} ${compact ? styles.headCool : ''}`}>
        <div className={styles.headMain}>
          <div className={styles.headBrand}>
            {compact && (
              <span className={styles.headIcon} aria-hidden>
                <IconSparkles size={20} />
              </span>
            )}
            <div>
              <h2 className={styles.title}>{title}</h2>
              <p className={styles.sub}>AI expense assistant</p>
            </div>
          </div>
          <div className={styles.headActions}>
            {onClose && (
              <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close assistant">
                ×
              </button>
            )}
          </div>
        </div>
      </header>

      <div className={styles.body}>
        {historyQuery.isLoading && conversationId != null && (
          <p className={styles.loadingHistory}>Loading conversation…</p>
        )}

        {chatError && (
          <div className={styles.bannerWrap}>
            <ErrorBanner message={chatError} onRetry={isAiUnavailable ? retryLast : undefined} />
          </div>
        )}

        <MessageList messages={messages} isThinking={isSending} compact={compact} />

        {!isSending && messages.length === 0 && (
          <div className={styles.sugg}>
            <p className={styles.suggTitle}>Try asking</p>
            <div className={styles.suggGrid}>
              {ASSISTANT_SUGGESTIONS.map((s) => (
                <button key={s} type="button" className={styles.suggBtn} onClick={() => sendMessage(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className={styles.composeFooter}>
        {pendingAction && (
          <PendingActionCard
            action={pendingAction}
            onResolved={appendAssistantResult}
            onDismiss={() => setPendingAction(null)}
          />
        )}
        <ChatInput onSend={sendMessage} disabled={isSending} variant={compact ? 'cool' : 'default'} />
      </div>
    </div>
  )
}
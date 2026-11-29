import { useEffect, useRef } from 'react'
import type { MessageResponse } from '../../types/api'
import { MessageBubble } from './MessageBubble'
import styles from './MessageList.module.css'

interface MessageListProps {
  messages: MessageResponse[]
  isThinking: boolean
  compact?: boolean
}

export function MessageList({ messages, isThinking, compact = false }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    endRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
  }, [messages, isThinking])

  if (messages.length === 0 && !isThinking) {
    if (compact) {
      return <div className={styles.listSpacer} aria-hidden />
    }
    return (
      <div className={styles.empty}>
        <p>Ask about your spending, add an expense, or search transactions.</p>
        <p className={styles.hint}>Example: &ldquo;How much did I spend this month?&rdquo;</p>
      </div>
    )
  }

  return (
    <div className={styles.list}>
      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} />
      ))}
      {isThinking && (
        <div className={styles.thinking} aria-live="polite" aria-busy="true">
          <span className={styles.thinkingLabel}>Assistant is thinking</span>
          <span className={styles.dots} aria-hidden>
            <i />
            <i />
            <i />
          </span>
        </div>
      )}
      <div ref={endRef} />
    </div>
  )
}
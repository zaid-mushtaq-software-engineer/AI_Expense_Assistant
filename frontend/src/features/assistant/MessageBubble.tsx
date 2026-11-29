import { Badge } from '../../components/Badge'
import type { MessageResponse } from '../../types/api'
import { formatDateTime } from '../../utils/dates'
import { toolLabel } from '../../utils/toolLabels'
import styles from './MessageBubble.module.css'

interface MessageBubbleProps {
  message: MessageResponse
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'USER'
  const tools = message.toolsUsed?.filter(Boolean) ?? []

  return (
    <div className={`${styles.row} ${isUser ? styles.rowUser : ''}`}>
      <span
        className={`${styles.avatar} ${isUser ? styles.userAvatar : styles.assistantAvatar}`}
        aria-hidden
      >
        {isUser ? 'U' : 'AI'}
      </span>
      <div className={`${styles.bubble} ${isUser ? styles.user : styles.assistant}`}>
        <p className={styles.content}>{message.content}</p>
        {!isUser && tools.length > 0 && (
          <div className={styles.tags} aria-label="Tools used">
            {tools.map((name) => (
              <Badge key={name} variant="ai">
                {toolLabel(name)}
              </Badge>
            ))}
          </div>
        )}
        <time className={styles.time} dateTime={message.createdAt}>
          {formatDateTime(message.createdAt)}
        </time>
      </div>
    </div>
  )
}
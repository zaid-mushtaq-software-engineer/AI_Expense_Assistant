import { NavLink, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { IconPlus } from '../../components/icons/Icons'
import { SkeletonRows } from '../../components/Skeleton'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useConversations } from './hooks/useConversations'
import styles from './ConversationList.module.css'

interface ConversationListProps {
  activeId?: number
  className?: string
  /** Route links for full-page chat; buttons for slide-over panel */
  mode?: 'nav' | 'panel'
  onSelect?: (id: number) => void
  onNewChat?: () => void
}

export function ConversationList({
  activeId,
  className,
  mode = 'nav',
  onSelect,
  onNewChat,
}: ConversationListProps) {
  const navigate = useNavigate()
  const isNarrow = useMediaQuery('(max-width: 960px)') && mode === 'panel'
  const { data, isLoading, isError } = useConversations()

  const handleNew = () => {
    if (mode === 'panel' && onNewChat) {
      onNewChat()
      return
    }
    navigate('/assistant')
  }

  return (
    <aside
      className={`${styles.sidebar} ${isNarrow ? styles.narrow : ''} ${className ?? ''}`}
      aria-label="Conversations"
    >
      <div className={styles.sideHead}>
        <span className={styles.sideTitle}>Chats</span>
        <Button variant="ai" size="small" className={styles.newChat} onClick={handleNew}>
          <IconPlus size={16} />
          New
        </Button>
      </div>
      {isLoading && <SkeletonRows count={4} />}
      {isError && <p className={styles.error}>Could not load conversations.</p>}
      {data && (
        <nav className={styles.list}>
          {data.content.length === 0 ? (
            <p className={styles.empty}>No conversations yet.</p>
          ) : mode === 'panel' ? (
            data.content.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`${styles.item} ${activeId === c.id ? styles.active : ''}`}
                onClick={() => onSelect?.(c.id)}
              >
                <b>{c.title}</b>
                <span>{c.lastMessagePreview}</span>
              </button>
            ))
          ) : (
            data.content.map((c) => (
              <NavLink
                key={c.id}
                to={`/assistant/${c.id}`}
                className={({ isActive }) =>
                  `${styles.item} ${isActive || activeId === c.id ? styles.active : ''}`
                }
              >
                <b>{c.title}</b>
                <span>{c.lastMessagePreview}</span>
              </NavLink>
            ))
          )}
        </nav>
      )}
    </aside>
  )
}
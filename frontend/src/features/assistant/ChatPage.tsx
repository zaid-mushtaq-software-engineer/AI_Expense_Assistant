import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { Button } from '../../components/Button'
import { ChatPane } from './ChatPane'
import { ConversationList } from './ConversationList'
import styles from './ChatPage.module.css'

export function ChatPage() {
  const { conversationId: idParam } = useParams()
  const navigate = useNavigate()
  const isMobile = useMediaQuery('(max-width: 960px)')

  const parsedId = idParam != null ? Number(idParam) : undefined
  const conversationId =
    parsedId != null && !Number.isNaN(parsedId) && parsedId > 0 ? parsedId : undefined
  const invalidId = idParam != null && conversationId === undefined

  useEffect(() => {
    if (invalidId) {
      navigate('/assistant', { replace: true })
    }
  }, [invalidId, navigate])

  return (
    <div className={styles.chatApp}>
      {!isMobile && (
        <ConversationList activeId={conversationId} className={styles.desktopSidebar} />
      )}
      <div className={styles.paneWrap}>
        {isMobile && (
          <div className={styles.mobileHead}>
            <Button variant="ghost" size="small" onClick={() => navigate('/assistant/history')}>
              Chats
            </Button>
            <Link to="/assistant/history" className={styles.historyLink}>
              History
            </Link>
          </div>
        )}
        <ChatPane
          conversationId={conversationId}
          onConversationIdChange={(id) => navigate(`/assistant/${id}`, { replace: true })}
          redirectOnInvalid
        />
      </div>
    </div>
  )
}
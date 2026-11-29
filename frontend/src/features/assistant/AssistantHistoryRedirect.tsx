import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAssistant } from './AssistantContext'

/** Legacy /assistant/history URL: open the slide-over assistant. */
export function AssistantHistoryRedirect() {
  const navigate = useNavigate()
  const { openNew } = useAssistant()

  useEffect(() => {
    openNew()
    navigate('/', { replace: true })
  }, [openNew, navigate])

  return null
}
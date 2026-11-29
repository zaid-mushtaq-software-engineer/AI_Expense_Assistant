import { useEffect, useState } from 'react'
import { IconSparkles } from '../../components/icons/Icons'
import { useAssistant } from './AssistantContext'
import styles from './AssistantFab.module.css'

const PULSE_KEY = 'assistant-fab-pulse-seen'

export function AssistantFab() {
  const { isOpen, openNew } = useAssistant()
  const [pulse, setPulse] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem(PULSE_KEY)) return
    setPulse(true)
    sessionStorage.setItem(PULSE_KEY, '1')
    const t = window.setTimeout(() => setPulse(false), 4000)
    return () => window.clearTimeout(t)
  }, [])

  if (isOpen) return null

  return (
    <button
      type="button"
      className={`${styles.fab} ${pulse ? styles.pulse : ''}`}
      onClick={openNew}
      aria-label="Open AI assistant"
    >
      <IconSparkles size={24} />
    </button>
  )
}
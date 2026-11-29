import { useCallback, useState, type KeyboardEvent } from 'react'
import { IconButton } from '../../components/IconButton'
import { IconSend } from '../../components/icons/Icons'
import styles from './ChatInput.module.css'

const MAX_LEN = 2000

interface ChatInputProps {
  onSend: (text: string) => void
  disabled?: boolean
  initialValue?: string
  variant?: 'default' | 'cool'
}

export function ChatInput({ onSend, disabled, initialValue = '', variant = 'default' }: ChatInputProps) {
  const [value, setValue] = useState(initialValue)

  const submit = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
  }, [value, disabled, onSend])

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className={`${styles.wrap} ${variant === 'cool' ? styles.wrapCool : ''}`}>
      <textarea
        className={styles.input}
        value={value}
        onChange={(e) => setValue(e.target.value.slice(0, MAX_LEN))}
        onKeyDown={onKeyDown}
        disabled={disabled}
        placeholder="Message the assistant…"
        rows={2}
        aria-label="Chat message"
        maxLength={MAX_LEN}
      />
      <IconButton
        variant={variant === 'cool' ? 'primary' : 'primary'}
        label="Send message"
        className={variant === 'cool' ? styles.sendCool : ''}
        onClick={submit}
        disabled={disabled || !value.trim()}
      >
        <IconSend size={18} />
      </IconButton>
    </div>
  )
}
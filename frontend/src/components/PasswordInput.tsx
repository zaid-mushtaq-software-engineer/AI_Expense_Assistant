import { useState, type InputHTMLAttributes } from 'react'
import { IconEye, IconEyeOff } from './icons/Icons'
import styles from './Input.module.css'
import pwStyles from './PasswordInput.module.css'

interface PasswordInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function PasswordInput({ label, error, id, className = '', ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)
  const inputId = id ?? props.name

  return (
    <div className={styles.field}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className={pwStyles.inputWrap}>
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={`${styles.input} ${pwStyles.input} ${className}`}
          {...props}
        />
        <button
          type="button"
          className={pwStyles.toggle}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          tabIndex={-1}
        >
          {visible ? <IconEyeOff size={18} /> : <IconEye size={18} />}
        </button>
      </div>
      <span className={styles.error} role={error ? 'alert' : undefined}>
        {error ?? ''}
      </span>
    </div>
  )
}
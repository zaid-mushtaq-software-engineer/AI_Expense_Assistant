import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './IconButton.module.css'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'default' | 'primary' | 'ghost'
  label: string
}

export function IconButton({
  children,
  variant = 'default',
  label,
  className = '',
  ...props
}: IconButtonProps) {
  const variantClass =
    variant === 'primary' ? styles.primary : variant === 'ghost' ? styles.ghost : ''
  return (
    <button
      type="button"
      className={`${styles.btn} ${variantClass} ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  )
}
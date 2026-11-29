import type { ReactNode } from 'react'
import styles from './Badge.module.css'

type BadgeVariant = 'default' | 'accent' | 'success' | 'danger' | 'warn' | 'ai'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
}

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  const variantClass =
    variant === 'accent'
      ? styles.accent
      : variant === 'success'
        ? styles.success
        : variant === 'danger'
          ? styles.danger
          : variant === 'warn'
            ? styles.warn
            : variant === 'ai'
              ? styles.ai
              : styles.default
  return <span className={`${styles.badge} ${variantClass} ${className}`}>{children}</span>
}
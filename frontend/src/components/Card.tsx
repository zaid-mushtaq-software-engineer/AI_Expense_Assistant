import type { HTMLAttributes, ReactNode } from 'react'
import styles from './Card.module.css'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  padding?: 'default' | 'sm' | 'lg'
  interactive?: boolean
  variant?: 'default' | 'ai'
}

export function Card({
  children,
  padding = 'default',
  interactive = false,
  variant = 'default',
  className = '',
  ...props
}: CardProps) {
  const classes = [
    styles.card,
    padding === 'sm' && styles['padded-sm'],
    padding === 'lg' && styles['padded-lg'],
    interactive && styles.interactive,
    variant === 'ai' && styles.gradientAi,
    className,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <div className={classes} {...props}>
      {children}
    </div>
  )
}
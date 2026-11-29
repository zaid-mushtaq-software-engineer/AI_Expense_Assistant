import styles from './Spinner.module.css'

interface SpinnerProps {
  size?: 'sm' | 'md'
  className?: string
}

export function Spinner({ size = 'sm', className = '' }: SpinnerProps) {
  return (
    <span
      className={`${styles.spinner} ${size === 'md' ? styles.md : styles.sm} ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}
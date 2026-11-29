import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { cancelAssistantAction, confirmAssistantAction } from '../../api/assistant.api'
import { ApiError } from '../../api/client'
import { invalidateExpensesAndAnalytics } from '../../api/invalidateCaches'
import { Button } from '../../components/Button'
import type { MessageResponse, PendingActionResponse } from '../../types/api'
import { formatDateTime } from '../../utils/dates'
import styles from './PendingActionCard.module.css'

interface PendingActionCardProps {
  action: PendingActionResponse
  onResolved: (message: MessageResponse) => void
  onDismiss: () => void
}

export function PendingActionCard({ action, onResolved, onDismiss }: PendingActionCardProps) {
  const queryClient = useQueryClient()
  const [expired, setExpired] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    const ends = new Date(action.expiresAt).getTime()
    const tick = () => setExpired(Date.now() >= ends)
    tick()
    const id = window.setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [action.expiresAt])

  const confirmMutation = useMutation({
    mutationFn: () => confirmAssistantAction(action.actionId),
    onSuccess: async (data) => {
      setActionError(null)
      onResolved(data.message)
      await invalidateExpensesAndAnalytics(queryClient)
      await queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError && err.body.error === 'ACTION_EXPIRED') {
        setExpired(true)
        setActionError('This action has expired. Ask the assistant to try again.')
        return
      }
      setActionError(err instanceof ApiError ? err.message : 'Could not confirm.')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => cancelAssistantAction(action.actionId),
    onSuccess: (data) => {
      setActionError(null)
      onResolved(data.message)
      onDismiss()
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError && err.body.error === 'ACTION_EXPIRED') {
        setExpired(true)
        setActionError('This action has expired.')
        onDismiss()
        return
      }
      setActionError(err instanceof ApiError ? err.message : 'Could not cancel.')
    },
  })

  const busy = confirmMutation.isPending || cancelMutation.isPending

  return (
    <div className={styles.card} role="region" aria-label="Action awaiting confirmation">
      <p className={styles.summary}>{action.summary}</p>
      <p className={styles.meta}>
        {expired ? (
          <span className={styles.expired}>Expired</span>
        ) : (
          <>Expires {formatDateTime(action.expiresAt)}</>
        )}
      </p>
      {actionError && <p className={styles.err}>{actionError}</p>}
      {!expired && (
        <div className={styles.actions}>
          <Button
            variant="primary"
            className={styles.warn}
            disabled={busy}
            onClick={() => confirmMutation.mutate()}
          >
            Confirm
          </Button>
          <Button disabled={busy} onClick={() => cancelMutation.mutate()}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  )
}
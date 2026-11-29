import { Badge } from '../../components/Badge'
import { IconTrendDown, IconTrendUp, IconWallet } from '../../components/icons/Icons'
import { CATEGORY_LABELS, type ExpenseCategory } from '../../types/api'
import { formatInr } from '../../utils/money'
import styles from './SummaryCards.module.css'

interface SummaryCardsProps {
  total: number
  expenseCount: number
  changeFromPrevious: number
  highestCategory: ExpenseCategory | null
  highestAmount?: number
  averagePerDay?: number
}

export function SummaryCards({
  total,
  expenseCount,
  changeFromPrevious,
  highestCategory,
  highestAmount,
  averagePerDay,
}: SummaryCardsProps) {
  const changeClass = changeFromPrevious > 0 ? styles.up : styles.down
  const changeLabel =
    changeFromPrevious === 0
      ? 'Same as last month'
      : `${formatInr(Math.abs(changeFromPrevious))} ${changeFromPrevious > 0 ? 'more' : 'less'} than last month`

  return (
    <div className={styles.grid}>
      <div className={styles.card}>
        <div className={styles.cardHead}>
          <span className={styles.label}>Spent this month</span>
          <span className={styles.iconWrap} aria-hidden>
            <IconWallet size={18} />
          </span>
        </div>
        <div className={`${styles.value} num`}>{formatInr(total)}</div>
        <div className={`${styles.hint} ${changeClass} num`}>
          {changeFromPrevious !== 0 && (
            changeFromPrevious > 0 ? (
              <IconTrendUp size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            ) : (
              <IconTrendDown size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            )
          )}
          {changeLabel}
        </div>
      </div>
      <div className={styles.card}>
        <div className={styles.cardHead}>
          <span className={styles.label}>Expenses logged</span>
          <Badge variant="accent">{expenseCount}</Badge>
        </div>
        <div className={`${styles.value} num`}>{expenseCount}</div>
        {averagePerDay !== undefined && (
          <div className={`${styles.hint} num`}>Avg {formatInr(averagePerDay)} per day</div>
        )}
      </div>
      <div className={styles.card}>
        <p className={styles.label}>Highest category</p>
        <div className={styles.value}>{highestCategory ? CATEGORY_LABELS[highestCategory] : '—'}</div>
        {highestCategory && highestAmount !== undefined && (
          <div className={`${styles.hint} num`}>{formatInr(highestAmount)}</div>
        )}
      </div>
    </div>
  )
}
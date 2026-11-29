import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { listExpenses } from '../../api/expenses.api'
import { queryKeys } from '../../api/queryKeys'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { CategoryChip } from '../../components/CategoryChip'
import { ErrorBanner } from '../../components/ErrorBanner'
import { IconSparkles } from '../../components/icons/Icons'
import { MoneyText } from '../../components/MoneyText'
import { SkeletonRows } from '../../components/Skeleton'
import { useToast } from '../../components/Toast'
import { monthYearLabel, formatDate } from '../../utils/dates'
import { useIsDesktopNav } from '../../hooks/useMediaQuery'
import { useAssistant } from '../assistant/AssistantContext'
import { CategoryDonut } from '../analytics/CategoryDonut'
import { MonthlyBars, monthlyBarsFromSummaries } from '../analytics/MonthlyBars'
import { getLastSixMonthPairs, useLastSixMonths } from '../analytics/hooks/useLastSixMonths'
import { useMonthlySummary } from '../analytics/hooks/useMonthlySummary'
import { SummaryCards } from '../analytics/SummaryCards'
import { AddExpenseModal } from '../expenses/AddExpenseModal'
import type { ExpenseFormValues } from '../expenses/expenseFormSchema'
import { toCreatePayload } from '../expenses/expenseFormSchema'
import { mutationMessage, useExpenseMutations } from '../expenses/useExpenseMutations'
import styles from './DashboardPage.module.css'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardPage() {
  const { user } = useAuth()
  const { openNew } = useAssistant()
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const monthly = useMonthlySummary(year, month)
  const sixQueries = useLastSixMonths(now)
  const recent = useQuery({
    queryKey: queryKeys.expenses({ page: 0, size: 5, sort: 'expenseDate,desc' }),
    queryFn: () => listExpenses({ page: 0, size: 5, sort: 'expenseDate,desc' }),
  })

  const [addOpen, setAddOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const { create } = useExpenseMutations()
  const { showToast } = useToast()
  const isDesktop = useIsDesktopNav()
  const navigate = useNavigate()

  const monthPairs = useMemo(() => {
    return getLastSixMonthPairs(now).map((p) => ({
      ...p,
      label: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(p.year, p.month - 1, 1)),
      current: p.year === year && p.month === month,
    }))
  }, [now, year, month])

  const barMonths = monthlyBarsFromSummaries(
    monthPairs,
    sixQueries.map((q) => q.data),
  )

  const highestAmount = monthly.data?.categories.find((c) => c.category === monthly.data?.highestCategory)?.amount

  const daysInMonth = new Date(year, month, 0).getDate()
  const averagePerDay =
    monthly.data && daysInMonth > 0 ? monthly.data.totalAmount / daysInMonth : 0

  const handleAdd = async (values: ExpenseFormValues) => {
    setFormError(null)
    try {
      await create.mutateAsync(toCreatePayload(values))
      showToast('Expense added')
      setAddOpen(false)
    } catch (e) {
      setFormError(mutationMessage(e, 'Could not add expense'))
      throw e
    }
  }

  const loading = monthly.isLoading || recent.isLoading
  const displayName = user?.name?.split(/\s+/)[0] ?? 'there'

  return (
    <div>
      <div className={styles.welcome}>
        <h1 className={styles.greeting}>
          {greeting()}, {displayName}
        </h1>
        <p className={styles.sub}>
          {monthYearLabel(year, month)} — your spending overview
        </p>
      </div>

      <Card variant="ai" className={styles.aiCard} interactive>
        <div className={styles.aiCardText}>
          <h2>AI expense assistant</h2>
          <p>Ask about your real spending, compare months, or log expenses in plain language.</p>
        </div>
        <div className={styles.aiActions}>
          <Button variant="ai" onClick={openNew}>
            <IconSparkles size={18} />
            Ask assistant
          </Button>
        </div>
      </Card>

      <div className={styles.actions} style={{ marginBottom: 16 }}>
        <Button
          variant="primary"
          onClick={() => (isDesktop ? setAddOpen(true) : navigate('/expenses/new'))}
        >
          Add expense
        </Button>
        <Button variant="ghost" onClick={() => navigate('/analytics')}>
          Full analytics
        </Button>
      </div>

      {(monthly.isError || recent.isError) && (
        <ErrorBanner
          message="Some dashboard data could not be loaded."
          onRetry={() => {
            monthly.refetch()
            recent.refetch()
          }}
        />
      )}

      {loading && <SkeletonRows count={6} />}

      {monthly.data && (
        <>
          <SummaryCards
            total={monthly.data.totalAmount}
            expenseCount={monthly.data.expenseCount}
            changeFromPrevious={monthly.data.changeFromPreviousMonth}
            highestCategory={monthly.data.highestCategory}
            highestAmount={highestAmount}
            averagePerDay={averagePerDay}
          />

          <div className={styles.grid2}>
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Where the money went</h2>
              <CategoryDonut categories={monthly.data.categories} />
            </section>
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>Last 6 months</h2>
              <MonthlyBars months={barMonths} />
            </section>
          </div>

          <section className={styles.sectionCard} style={{ marginTop: 16 }}>
            <h2 className={styles.sectionTitle}>Recent expenses</h2>
            {recent.data && recent.data.content.length === 0 && (
              <p style={{ color: 'var(--text-muted)', margin: 0 }}>No expenses yet.</p>
            )}
            {recent.data && recent.data.content.length > 0 && (
              <div className={styles.recentList}>
                {recent.data.content.map((e) => (
                  <Link key={e.id} to={`/expenses/${e.id}`} className={styles.recentRow}>
                    <div className={styles.recentMain}>
                      <span className={styles.recentDesc}>{e.description || 'Expense'}</span>
                      <div className={styles.recentMeta}>
                        <span className="num">{formatDate(e.expenseDate)}</span>
                        <CategoryChip category={e.category} />
                      </div>
                    </div>
                    <span className={`${styles.recentAmount} num`}>
                      <MoneyText amount={e.amount} />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <AddExpenseModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAdd} formError={formError} />
    </div>
  )
}
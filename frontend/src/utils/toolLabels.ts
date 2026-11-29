const TOOL_LABELS: Record<string, string> = {
  getTotalSpending: 'Total spending',
  getCategorySpending: 'Category breakdown',
  getHighestSpendingCategory: 'Highest category',
  getMonthlySummary: 'Monthly summary',
  getDateRangeReport: 'Spending report',
  searchExpenses: 'Search expenses',
  proposeExpenseCreation: 'Propose add expense',
  proposeExpenseDeletion: 'Propose delete',
  proposeExpenseUpdate: 'Propose edit',
}

export function toolLabel(name: string): string {
  return TOOL_LABELS[name] ?? name
}

/** Tools that mutate data immediately (none — creates/updates/deletes go through pending confirm). */
const IMMEDIATE_WRITE_TOOLS = new Set<string>()

export function shouldInvalidateCachesForTools(toolsUsed: string[] | undefined): boolean {
  if (!toolsUsed?.length) return false
  return toolsUsed.some((t) => IMMEDIATE_WRITE_TOOLS.has(t))
}
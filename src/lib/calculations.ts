import {
  CATEGORY_COLORS,
  CATEGORY_META,
  CATEGORY_ORDER,
  DEFAULT_PERCENTAGES,
  SUBCATEGORY_META,
} from './constants'
import { isExpenseVisible } from './profile'
import type {
  BudgetProfile,
  BudgetSummary,
  CategoryBreakdown,
  CategoryId,
  CategoryPercentages,
  Expense,
  SubcategoryId,
} from '../types'
import { monthKey, pct, roundMoney } from './utils'

export function expensesForMonth(
  profile: BudgetProfile,
  month: string,
  options: { includeHidden?: boolean } = {},
): Expense[] {
  return profile.expenses.filter((expense) => {
    if (monthKey(expense.date) !== month) return false
    if (options.includeHidden) return true
    return isExpenseVisible(expense, profile.settings)
  })
}

export function isExpenseHidden(expense: Expense, profile: BudgetProfile): boolean {
  return !isExpenseVisible(expense, profile.settings)
}

export function actualByCategory(profile: BudgetProfile, month: string): Record<CategoryId, number> {
  const result = { housing: 0, transport: 0, leisure: 0, savings: 0, donation: 0 } as Record<
    CategoryId,
    number
  >
  for (const expense of expensesForMonth(profile, month)) {
    result[expense.category] = roundMoney((result[expense.category] ?? 0) + expense.amount)
  }
  return result
}

export function actualBySubcategory(
  profile: BudgetProfile,
  month: string,
): Record<SubcategoryId, number> {
  const result = {} as Record<SubcategoryId, number>
  for (const sub of Object.keys(SUBCATEGORY_META) as SubcategoryId[]) result[sub] = 0
  for (const expense of expensesForMonth(profile, month)) {
    result[expense.subcategory] = roundMoney((result[expense.subcategory] ?? 0) + expense.amount)
  }
  return result
}

export function categoryStatus(actual: number, budget: number): CategoryBreakdown['status'] {
  if (actual > budget) return 'exceeded'
  if (budget > 0 && actual / budget >= 0.8) return 'warning'
  return 'ok'
}

export function categoryBudget(profile: BudgetProfile, category: CategoryId): number {
  return roundMoney((profile.settings.salary * profile.percentages[category]) / 100)
}

export function computeBudgetSummary(profile: BudgetProfile, month: string): BudgetSummary {
  const salary = Math.max(0, profile.settings.salary)
  const otherIncome = Math.max(0, profile.settings.otherIncome)
  const totalIncome = salary + otherIncome
  const actuals = actualByCategory(profile, month)

  const categories: CategoryBreakdown[] = CATEGORY_ORDER.map((id) => {
    const percentage = profile.percentages[id]
    const budget = roundMoney((salary * percentage) / 100)
    const actual = actuals[id] ?? 0
    const remaining = roundMoney(budget - actual)
    const ratio = budget > 0 ? (actual / budget) * 100 : actual > 0 ? 100 : 0
    return {
      id,
      percentage,
      budget,
      actual,
      remaining,
      ratio,
      status: categoryStatus(actual, budget),
    }
  })

  const totalBudget = roundMoney(categories.reduce((sum, item) => sum + item.budget, 0))
  const totalActual = roundMoney(categories.reduce((sum, item) => sum + item.actual, 0))
  const spending = roundMoney(
    categories
      .filter((item) => item.id !== 'savings')
      .reduce((sum, item) => sum + item.actual, 0),
  )
  const savings = actuals.savings ?? 0
  const donation = actuals.donation ?? 0
  const remaining = roundMoney(totalIncome - totalActual)
  const savingsBudget = categories.find((item) => item.id === 'savings')?.budget ?? 0

  return {
    salary,
    otherIncome,
    totalIncome,
    totalBudget,
    totalActual,
    spending,
    savings,
    donation,
    remaining,
    consumptionRate: totalIncome > 0 ? (spending / totalIncome) * 100 : 0,
    savingsRate: totalIncome > 0 ? (savings / totalIncome) * 100 : 0,
    categories,
    overspent: categories.filter((item) => item.status === 'exceeded'),
    warnings: categories.filter((item) => item.status === 'warning'),
    emergencyBudget: roundMoney((savingsBudget * profile.savingsSplit.emergency) / 100),
    longTermBudget: roundMoney((savingsBudget * profile.savingsSplit.longTerm) / 100),
  }
}

export function totalRates(percentages: CategoryPercentages): number {
  return roundMoney(CATEGORY_ORDER.reduce((sum, id) => sum + (percentages[id] || 0), 0))
}

export function ratesAreValid(percentages: CategoryPercentages): boolean {
  return Math.abs(totalRates(percentages) - 100) < 0.001
}

export function savingsSplitTotal(profile: Pick<BudgetProfile, 'savingsSplit'>): number {
  return roundMoney(profile.savingsSplit.emergency + profile.savingsSplit.longTerm)
}

export function savingsSplitIsValid(profile: Pick<BudgetProfile, 'savingsSplit'>): boolean {
  return Math.abs(savingsSplitTotal(profile) - 100) < 0.001
}

export function donationSuggestedAmount(profile: BudgetProfile): number {
  if (profile.donationMode === 'manual') return Math.max(0, profile.donationAmount)
  return categoryBudget(profile, 'donation')
}

export function defaultPercentages(): CategoryPercentages {
  return { ...DEFAULT_PERCENTAGES }
}

export function getCategoryColor(category: CategoryId): string {
  return CATEGORY_COLORS[category] ?? '#94a3b8'
}

export function getSubcategoryBudget(profile: BudgetProfile, subcategory: SubcategoryId): number {
  if (subcategory === 'emergency_savings') {
    return roundMoney((categoryBudget(profile, 'savings') * profile.savingsSplit.emergency) / 100)
  }
  if (subcategory === 'long_term_savings') {
    return roundMoney((categoryBudget(profile, 'savings') * profile.savingsSplit.longTerm) / 100)
  }
  return 0
}

export interface MonthHistoryPoint {
  month: string
  income: number
  budget: number
  actual: number
  spending: number
  savings: number
  remaining: number
}

export function getMonthlyHistory(profile: BudgetProfile, selectedMonth?: string): MonthHistoryPoint[] {
  const visibleExpenses = profile.expenses.filter((expense) =>
    isExpenseVisible(expense, profile.settings),
  )
  const months = new Set(visibleExpenses.map((expense) => monthKey(expense.date)))
  if (selectedMonth) months.add(selectedMonth)
  if (profile.archives.length > 0) {
    for (const archive of profile.archives) months.add(archive.month)
  }

  return [...months]
    .sort()
    .map((month) => {
      const summary = computeBudgetSummary(profile, month)
      return {
        month,
        income: summary.totalIncome,
        budget: summary.totalBudget,
        actual: summary.totalActual,
        spending: summary.spending,
        savings: summary.savings,
        remaining: summary.remaining,
      }
    })
}

export function getYearHistory(
  profile: BudgetProfile,
  year: number,
  selectedMonth?: string,
): MonthHistoryPoint[] {
  return getMonthlyHistory(profile, selectedMonth).filter((point) =>
    point.month.startsWith(`${year}-`),
  )
}

export function getAvailableYears(profile: BudgetProfile, selectedMonth: string): number[] {
  const years = new Set<number>([Number(selectedMonth.slice(0, 4))])
  for (const expense of profile.expenses) {
    years.add(Number(expense.date.slice(0, 4)))
  }
  for (const archive of profile.archives) {
    years.add(Number(archive.month.slice(0, 4)))
  }
  return [...years].filter((year) => Number.isFinite(year)).sort((a, b) => b - a)
}

export function simulateBudgetSummary(
  profile: BudgetProfile,
  month: string,
  salary: number,
  percentages: CategoryPercentages,
): BudgetSummary {
  const simulatedProfile: BudgetProfile = {
    ...profile,
    settings: { ...profile.settings, salary: Math.max(0, salary) },
    percentages,
  }
  return computeBudgetSummary(simulatedProfile, month)
}

export function getAnnualSavingsProjection(profile: BudgetProfile, month: string): number {
  const summary = computeBudgetSummary(profile, month)
  const base = summary.savings > 0 ? summary.savings : categoryBudget(profile, 'savings')
  return roundMoney(base * 12)
}

export type InsightTone = 'danger' | 'warning' | 'success' | 'info'

export type BudgetInsight =
  | { code: 'overspent'; tone: 'danger'; category: CategoryId; amount: number }
  | { code: 'warning'; tone: 'warning'; category: CategoryId; percent: number; amount: number }
  | { code: 'savingsLow'; tone: 'warning'; amount: number; percent: number }
  | { code: 'savingsGood'; tone: 'success'; amount: number }
  | { code: 'donation'; tone: 'info'; amount: number }
  | { code: 'annualProjection'; tone: 'info'; amount: number }
  | { code: 'allGood'; tone: 'success' }
  | { code: 'noData'; tone: 'info' }

export function getBudgetInsights(
  profile: BudgetProfile,
  summary: BudgetSummary,
): BudgetInsight[] {
  if (summary.totalActual <= 0) {
    return [{ code: 'noData', tone: 'info' }]
  }

  const insights: BudgetInsight[] = []

  for (const category of summary.overspent) {
    insights.push({
      code: 'overspent',
      tone: 'danger',
      category: category.id,
      amount: Math.abs(category.remaining),
    })
  }

  for (const category of summary.warnings) {
    insights.push({
      code: 'warning',
      tone: 'warning',
      category: category.id,
      percent: category.ratio,
      amount: Math.max(0, category.remaining),
    })
  }

  const savingsCategory = summary.categories.find((item) => item.id === 'savings')
  if (savingsCategory) {
    if (summary.savings < savingsCategory.budget) {
      insights.push({
        code: 'savingsLow',
        tone: 'warning',
        amount: roundMoney(savingsCategory.budget - summary.savings),
        percent: savingsCategory.percentage,
      })
    } else if (summary.savings > 0) {
      insights.push({ code: 'savingsGood', tone: 'success', amount: summary.savings })
    }
  }

  const donationBudget = categoryBudget(profile, 'donation')
  if (summary.donation <= 0 && donationBudget > 0) {
    insights.push({ code: 'donation', tone: 'info', amount: donationSuggestedAmount(profile) })
  }

  insights.push({
    code: 'annualProjection',
    tone: 'info',
    amount: roundMoney((summary.savings > 0 ? summary.savings : categoryBudget(profile, 'savings')) * 12),
  })

  if (insights.length === 1) {
    insights.unshift({ code: 'allGood', tone: 'success' })
  }

  return insights.slice(0, 5)
}

export function getAnnualTotals(profile: BudgetProfile, year: number): {
  income: number
  spending: number
  savings: number
  actual: number
  months: number
} {
  const points = getYearHistory(profile, year)
  return {
    income: roundMoney(points.reduce((sum, point) => sum + point.income, 0)),
    spending: roundMoney(points.reduce((sum, point) => sum + point.spending, 0)),
    savings: roundMoney(points.reduce((sum, point) => sum + point.savings, 0)),
    actual: roundMoney(points.reduce((sum, point) => sum + point.actual, 0)),
    months: points.filter((point) => point.actual > 0).length,
  }
}

export function getConsumptionLabel(
  summary: BudgetSummary,
): 'ok' | 'warning' | 'exceeded' {
  if (summary.spending > summary.totalIncome) return 'exceeded'
  if (summary.totalIncome > 0 && summary.spending / summary.totalIncome >= 0.8) return 'warning'
  return 'ok'
}

export function getCategorySubcategoryBreakdown(
  profile: BudgetProfile,
  month: string,
  category: CategoryId,
): { subcategory: SubcategoryId; actual: number; budget: number }[] {
  const actuals = actualBySubcategory(profile, month)
  return CATEGORY_META[category].subcategories
    .filter((sub) => isExpenseVisible(
      {
        id: 'check',
        date: `${month}-01`,
        category,
        subcategory: sub,
        description: '',
        amount: 0,
        paymentMethod: 'other',
        createdAt: '',
        updatedAt: '',
      },
      profile.settings,
    ))
    .map((subcategory) => ({
      subcategory,
      actual: actuals[subcategory] ?? 0,
      budget: getSubcategoryBudget(profile, subcategory),
    }))
}

export function percentOf(amount: number, total: number): number {
  return total > 0 ? (amount / total) * 100 : 0
}

export function ratioPercent(actual: number, budget: number): number {
  return pct(actual, budget)
}

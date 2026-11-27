import {
  DEFAULT_PERCENTAGES,
  DEFAULT_SAVINGS_SPLIT,
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  SUBCATEGORY_META,
} from './constants'
import type {
  AppState,
  BudgetProfile,
  CategoryId,
  CategoryPercentages,
  Expense,
  FinancialSettings,
  MonthlyArchive,
  PaymentMethod,
  SavingsSplit,
  SubcategoryId,
} from '../types'
import { createEmptyState } from './demo'
import {
  currentMonthKey,
  isValidMonth,
  monthKey,
  safeCurrency,
  safeNumber,
  uid,
} from './utils'

const CATEGORY_IDS: CategoryId[] = ['housing', 'transport', 'leisure', 'savings', 'donation']
const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'transfer', 'check', 'other']

function normalizeSettings(raw: Partial<FinancialSettings> | undefined): FinancialSettings {
  const source = raw ?? {}
  return {
    salary: Math.max(0, safeNumber(source.salary, DEFAULT_SETTINGS.salary)),
    currency: safeCurrency(source.currency ?? DEFAULT_SETTINGS.currency),
    otherIncome: Math.max(0, safeNumber(source.otherIncome, 0)),
    housingStatus: source.housingStatus === 'owner' ? 'owner' : 'tenant',
    rent: Math.max(0, safeNumber(source.rent, 0)),
    mortgageStatus: source.mortgageStatus === 'with_mortgage' ? 'with_mortgage' : 'without_mortgage',
    mortgagePayment: Math.max(0, safeNumber(source.mortgagePayment, 0)),
    transportStatus: source.transportStatus === 'non_motorized' ? 'non_motorized' : 'motorized',
    fuel: Math.max(0, safeNumber(source.fuel, 0)),
    carInsurance: Math.max(0, safeNumber(source.carInsurance, 0)),
    carMaintenance: Math.max(0, safeNumber(source.carMaintenance, 0)),
    publicTransport: Math.max(0, safeNumber(source.publicTransport, 0)),
  }
}

function normalizePercentages(raw: Partial<CategoryPercentages> | undefined): CategoryPercentages {
  const source = raw ?? {}
  return {
    housing: Math.max(0, safeNumber(source.housing, DEFAULT_PERCENTAGES.housing)),
    transport: Math.max(0, safeNumber(source.transport, DEFAULT_PERCENTAGES.transport)),
    leisure: Math.max(0, safeNumber(source.leisure, DEFAULT_PERCENTAGES.leisure)),
    savings: Math.max(0, safeNumber(source.savings, DEFAULT_PERCENTAGES.savings)),
    donation: Math.max(0, safeNumber(source.donation, DEFAULT_PERCENTAGES.donation)),
  }
}

function normalizeSavingsSplit(raw: Partial<SavingsSplit> | undefined): SavingsSplit {
  const source = raw ?? {}
  return {
    emergency: Math.max(0, safeNumber(source.emergency, DEFAULT_SAVINGS_SPLIT.emergency)),
    longTerm: Math.max(0, safeNumber(source.longTerm, DEFAULT_SAVINGS_SPLIT.longTerm)),
  }
}

function normalizeExpense(raw: Partial<Expense>, fallbackDate: string): Expense | null {
  if (!raw || !raw.category || !CATEGORY_IDS.includes(raw.category)) return null
  if (!raw.subcategory || !SUBCATEGORY_META[raw.subcategory]) return null
  const category = raw.category as CategoryId
  const subcategory = raw.subcategory as SubcategoryId
  if (SUBCATEGORY_META[subcategory].category !== category) return null
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
    ? raw.date
    : fallbackDate
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid('expense'),
    date,
    category,
    subcategory,
    description: typeof raw.description === 'string' ? raw.description.slice(0, 240) : '',
    amount: Math.max(0, safeNumber(raw.amount, 0)),
    paymentMethod: PAYMENT_METHODS.includes(raw.paymentMethod as PaymentMethod)
      ? (raw.paymentMethod as PaymentMethod)
      : 'card',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  }
}

function normalizeArchive(raw: Partial<MonthlyArchive>): MonthlyArchive | null {
  if (!raw || typeof raw.month !== 'string' || !isValidMonth(raw.month)) return null
  const byCategory = { housing: 0, transport: 0, leisure: 0, savings: 0, donation: 0 } as Record<
    CategoryId,
    number
  >
  if (raw.byCategory) {
    for (const id of CATEGORY_IDS) byCategory[id] = Math.max(0, safeNumber(raw.byCategory[id], 0))
  }
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid('archive'),
    month: raw.month,
    closedAt: typeof raw.closedAt === 'string' ? raw.closedAt : new Date().toISOString(),
    salary: Math.max(0, safeNumber(raw.salary, 0)),
    otherIncome: Math.max(0, safeNumber(raw.otherIncome, 0)),
    expenses: Math.max(0, safeNumber(raw.expenses, 0)),
    savings: Math.max(0, safeNumber(raw.savings, 0)),
    remaining: safeNumber(raw.remaining, 0),
    byCategory,
  }
}

export function normalizeProfile(raw: Partial<BudgetProfile>, index: number): BudgetProfile {
  const now = new Date().toISOString()
  const settings = normalizeSettings(raw.settings)
  const fallbackDate = `${currentMonthKey()}-01`
  const expenses = Array.isArray(raw.expenses)
    ? raw.expenses
        .map((expense) => normalizeExpense(expense, fallbackDate))
        .filter((expense): expense is Expense => Boolean(expense))
    : []
  const archives = Array.isArray(raw.archives)
    ? raw.archives
        .map(normalizeArchive)
        .filter((archive): archive is MonthlyArchive => Boolean(archive))
    : []

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid('profile'),
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 80)
        : `Profil ${index + 1}`,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    settings,
    percentages: normalizePercentages(raw.percentages),
    savingsSplit: normalizeSavingsSplit(raw.savingsSplit),
    donationMode: raw.donationMode === 'manual' ? 'manual' : 'auto',
    donationAmount: Math.max(0, safeNumber(raw.donationAmount, 0)),
    expenses: expenses.map((expense) => ({ ...expense, date: expense.date || fallbackDate })),
    archives,
  }
}

export function normalizeState(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') return createEmptyState()
  const source = raw as Partial<AppState>
  const rawProfiles = Array.isArray(source.profiles)
    ? (source.profiles as unknown[])
    : []
  const profiles = rawProfiles
    .filter(
      (profile): profile is Partial<BudgetProfile> =>
        Boolean(profile && typeof profile === 'object'),
    )
    .map((profile, index) => normalizeProfile(profile, index))

  const selectedMonth =
    typeof source.selectedMonth === 'string' && isValidMonth(source.selectedMonth)
      ? source.selectedMonth
      : currentMonthKey()
  const activeProfileId =
    typeof source.activeProfileId === 'string' &&
    profiles.some((profile) => profile.id === source.activeProfileId)
      ? source.activeProfileId
      : profiles[0]?.id ?? ''

  return {
    version: 1,
    language: source.language === 'ar' ? 'ar' : 'fr',
    activeProfileId,
    selectedMonth,
    profiles,
  }
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return createEmptyState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createEmptyState()
    return normalizeState(JSON.parse(raw))
  } catch (error) {
    console.warn('Unable to load local budget data', error)
    return createEmptyState()
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    console.warn('Unable to persist local budget data', error)
  }
}

export function exportStateJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'mon-budget',
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  )
}

export function parseImportedState(text: string): AppState {
  const parsed = JSON.parse(text)
  const candidate = parsed?.state ?? parsed
  if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.profiles)) {
    throw new Error('Invalid backup')
  }
  return normalizeState(candidate)
}

export function normalizeExpenseForImport(expense: Partial<Expense>): Expense | null {
  return normalizeExpense(expense, `${currentMonthKey()}-01`)
}

export function expenseMonth(expense: Expense): string {
  return monthKey(expense.date)
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppState,
  BudgetProfile,
  Expense,
  Language,
  PageId,
} from '../types'
import { translate, type TranslationKey } from '../lib/i18n'
import {
  createEmptyState,
  createDemoState,
} from '../lib/demo'
import {
  exportStateJson,
  loadState,
  normalizeState,
  parseImportedState,
  saveState,
} from '../lib/storage'
import { createExpense, getFixedCharges } from '../lib/profile'
import { addMonths, currentMonthKey, formatCurrency, safeNumber, uid } from '../lib/utils'
import { computeBudgetSummary } from '../lib/calculations'
import { DEFAULT_PERCENTAGES } from '../lib/constants'
import type { MonthlyArchive, CategoryId } from '../types'

export interface ToastMessage {
  id: string
  message: string
  tone: 'success' | 'error' | 'info' | 'warning'
}

export interface ProfileConfiguration {
  name: string
  settings: BudgetProfile['settings']
  percentages: BudgetProfile['percentages']
  savingsSplit: BudgetProfile['savingsSplit']
  donationMode: BudgetProfile['donationMode']
  donationAmount: number
}

interface AppContextValue {
  state: AppState
  activeProfile: BudgetProfile | null
  language: Language
  dir: 'ltr' | 'rtl'
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
  formatMoney: (amount: number, compact?: boolean) => string
  setLanguage: (language: Language) => void
  setMonth: (month: string) => void
  setActiveProfile: (id: string) => void
  addProfile: (profile: BudgetProfile, activate?: boolean) => void
  updateProfileConfiguration: (id: string, config: ProfileConfiguration) => void
  updateProfileName: (id: string, name: string) => void
  deleteProfile: (id: string) => boolean
  duplicateProfile: (id: string) => void
  resetPercentages: (id: string) => void
  addExpense: (expense: Expense) => void
  updateExpense: (expense: Expense) => void
  deleteExpense: (id: string) => void
  addFixedCharges: (month: string) => number
  closeMonth: (month: string) => boolean
  loadDemo: () => void
  clearAllData: () => void
  importState: (text: string) => void
  exportBackup: () => void
  toasts: ToastMessage[]
  toast: (message: string, tone?: ToastMessage['tone']) => void
  dismissToast: (id: string) => void
  page: PageId
  setPage: (page: PageId) => void
  expenseDialogOpen: boolean
  editingExpense: Expense | null
  openExpenseDialog: (expense?: Expense) => void
  closeExpenseDialog: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function cloneProfile(profile: BudgetProfile): BudgetProfile {
  const now = new Date().toISOString()
  return {
    ...profile,
    id: uid('profile'),
    name: `${profile.name} (${profile.id ? 'copie' : 'copie'})`,
    createdAt: now,
    updatedAt: now,
    settings: { ...profile.settings },
    percentages: { ...profile.percentages },
    savingsSplit: { ...profile.savingsSplit },
    expenses: profile.expenses.map((expense) => ({
      ...expense,
      id: uid('expense'),
      createdAt: now,
      updatedAt: now,
    })),
    archives: profile.archives.map((archive) => ({ ...archive, id: uid('archive') })),
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState())
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [page, setPage] = useState<PageId>('dashboard')
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    const root = document.documentElement
    root.lang = state.language
    root.dir = state.language === 'ar' ? 'rtl' : 'ltr'
    document.title =
      state.language === 'ar'
        ? 'ميزانيتي — الميزانية المثالية للموظف'
        : 'Mon Budget — Le Budget Idéal du Salarié'
  }, [state.language])

  const activeProfile = useMemo(
    () =>
      state.profiles.find((profile) => profile.id === state.activeProfileId) ??
      state.profiles[0] ??
      null,
    [state.profiles, state.activeProfileId],
  )

  const language = state.language
  const dir = language === 'ar' ? 'rtl' : 'ltr'

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language],
  )

  const formatMoney = useCallback(
    (amount: number, compact = false) =>
      formatCurrency(amount, activeProfile?.settings.currency ?? 'MAD', language, compact),
    [activeProfile?.settings.currency, language],
  )

  const toast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = uid('toast')
    setToasts((current) => [...current.slice(-3), { id, message, tone }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id))
    }, 4200)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const setLanguage = useCallback((nextLanguage: Language) => {
    setState((current) => ({ ...current, language: nextLanguage }))
  }, [])

  const setMonth = useCallback((month: string) => {
    setState((current) => ({ ...current, selectedMonth: month }))
  }, [])

  const setActiveProfile = useCallback((id: string) => {
    setState((current) => {
      if (!current.profiles.some((profile) => profile.id === id)) return current
      return { ...current, activeProfileId: id }
    })
  }, [])

  const addProfile = useCallback((profile: BudgetProfile, activate = true) => {
    setState((current) => ({
      ...current,
      profiles: [...current.profiles, profile],
      activeProfileId: activate || !current.activeProfileId ? profile.id : current.activeProfileId,
      selectedMonth: current.selectedMonth || currentMonthKey(),
    }))
  }, [])

  const updateProfileConfiguration = useCallback(
    (id: string, config: ProfileConfiguration) => {
      setState((current) => ({
        ...current,
        profiles: current.profiles.map((profile) =>
          profile.id === id
            ? {
                ...profile,
                name: config.name.trim() || profile.name,
                settings: { ...config.settings },
                percentages: { ...config.percentages },
                savingsSplit: { ...config.savingsSplit },
                donationMode: config.donationMode,
                donationAmount: Math.max(0, safeNumber(config.donationAmount, 0)),
                updatedAt: new Date().toISOString(),
              }
            : profile,
        ),
      }))
    },
    [],
  )

  const updateProfileName = useCallback((id: string, name: string) => {
    setState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === id
          ? { ...profile, name: name.trim().slice(0, 80) || profile.name, updatedAt: new Date().toISOString() }
          : profile,
      ),
    }))
  }, [])

  const deleteProfile = useCallback((id: string): boolean => {
    let deleted = false
    setState((current) => {
      if (current.profiles.length <= 1) return current
      const profiles = current.profiles.filter((profile) => profile.id !== id)
      if (profiles.length === current.profiles.length) return current
      deleted = true
      return {
        ...current,
        profiles,
        activeProfileId:
          current.activeProfileId === id ? profiles[0]?.id ?? '' : current.activeProfileId,
      }
    })
    return deleted
  }, [])

  const duplicateProfile = useCallback((id: string) => {
    setState((current) => {
      const source = current.profiles.find((profile) => profile.id === id)
      if (!source) return current
      const copy = cloneProfile(source)
      copy.name = `${source.name} (${current.language === 'ar' ? 'نسخة' : 'copie'})`
      const index = current.profiles.findIndex((profile) => profile.id === id)
      const profiles = [...current.profiles]
      profiles.splice(index + 1, 0, copy)
      return { ...current, profiles, activeProfileId: copy.id }
    })
  }, [])

  const resetPercentages = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === id
          ? { ...profile, percentages: { ...DEFAULT_PERCENTAGES }, updatedAt: new Date().toISOString() }
          : profile,
      ),
    }))
  }, [])

  const addExpense = useCallback((expense: Expense) => {
    setState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === current.activeProfileId
          ? {
              ...profile,
              expenses: [...profile.expenses, { ...expense, updatedAt: new Date().toISOString() }],
              updatedAt: new Date().toISOString(),
            }
          : profile,
      ),
    }))
  }, [])

  const updateExpense = useCallback((expense: Expense) => {
    setState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === current.activeProfileId
          ? {
              ...profile,
              expenses: profile.expenses.map((item) =>
                item.id === expense.id
                  ? { ...expense, updatedAt: new Date().toISOString() }
                  : item,
              ),
              updatedAt: new Date().toISOString(),
            }
          : profile,
      ),
    }))
  }, [])

  const deleteExpense = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      profiles: current.profiles.map((profile) =>
        profile.id === current.activeProfileId
          ? {
              ...profile,
              expenses: profile.expenses.filter((expense) => expense.id !== id),
              updatedAt: new Date().toISOString(),
            }
          : profile,
      ),
    }))
  }, [])

  const addFixedCharges = useCallback(
    (month: string): number => {
      if (!activeProfile) return 0
      const charges = getFixedCharges(activeProfile.settings)
      const existing = activeProfile.expenses.filter((expense) => expense.date.startsWith(month))
      const toAdd = charges.filter(
        (charge) =>
          !existing.some(
            (expense) =>
              expense.subcategory === charge.subcategory &&
              Math.abs(expense.amount - charge.amount) < 0.01,
          ),
      )
      if (toAdd.length === 0) return 0
      const day = month === currentMonthKey() ? Math.min(new Date().getDate(), 28) : 1
      const date = `${month}-${String(day).padStart(2, '0')}`
      setState((current) => ({
        ...current,
        profiles: current.profiles.map((profile) => {
          if (profile.id !== current.activeProfileId) return profile
          const additions = toAdd.map((charge) =>
            createExpense({
              category: charge.category,
              subcategory: charge.subcategory,
              amount: charge.amount,
              description: translate(current.language, charge.labelKey as TranslationKey),
              date,
              paymentMethod: 'transfer',
            }),
          )
          return {
            ...profile,
            expenses: [...profile.expenses, ...additions],
            updatedAt: new Date().toISOString(),
          }
        }),
      }))
      return toAdd.length
    },
    [activeProfile],
  )

  const closeMonth = useCallback(
    (month: string): boolean => {
      if (!activeProfile) return false
      const summary = computeBudgetSummary(activeProfile, month)
      const archive: MonthlyArchive = {
        id: uid('archive'),
        month,
        closedAt: new Date().toISOString(),
        salary: summary.salary,
        otherIncome: summary.otherIncome,
        expenses: summary.spending,
        savings: summary.savings,
        remaining: summary.remaining,
        byCategory: summary.categories.reduce(
          (acc, category) => {
            acc[category.id] = category.actual
            return acc
          },
          { housing: 0, transport: 0, leisure: 0, savings: 0, donation: 0 } as Record<
            CategoryId,
            number
          >,
        ),
      }
      setState((current) => ({
        ...current,
        selectedMonth: addMonths(month, 1),
        profiles: current.profiles.map((profile) =>
          profile.id === current.activeProfileId
            ? {
                ...profile,
                archives: [...profile.archives.filter((item) => item.month !== month), archive],
                updatedAt: new Date().toISOString(),
              }
            : profile,
        ),
      }))
      return true
    },
    [activeProfile],
  )

  const loadDemo = useCallback(() => {
    setState((current) => createDemoState(current.language))
    setPage('dashboard')
  }, [])

  const clearAllData = useCallback(() => {
    setState((current) => createEmptyState(current.language))
    setPage('dashboard')
  }, [])

  const importState = useCallback((text: string) => {
    const imported = parseImportedState(text)
    setState(imported)
  }, [])

  const exportBackup = useCallback(() => {
    const json = exportStateJson(state)
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `mon-budget-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }, [state])

  const openExpenseDialog = useCallback((expense?: Expense) => {
    setEditingExpense(expense ?? null)
    setExpenseDialogOpen(true)
  }, [])

  const closeExpenseDialog = useCallback(() => {
    setExpenseDialogOpen(false)
    setEditingExpense(null)
  }, [])

  const value: AppContextValue = {
    state,
    activeProfile,
    language,
    dir,
    t,
    formatMoney,
    setLanguage,
    setMonth,
    setActiveProfile,
    addProfile,
    updateProfileConfiguration,
    updateProfileName,
    deleteProfile,
    duplicateProfile,
    resetPercentages,
    addExpense,
    updateExpense,
    deleteExpense,
    addFixedCharges,
    closeMonth,
    loadDemo,
    clearAllData,
    importState,
    exportBackup,
    toasts,
    toast,
    dismissToast,
    page,
    setPage,
    expenseDialogOpen,
    editingExpense,
    openExpenseDialog,
    closeExpenseDialog,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}

export function useNormalizedImport(text: string): AppState {
  return normalizeState(parseImportedState(text))
}

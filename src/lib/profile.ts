import {
  DEFAULT_PERCENTAGES,
  DEFAULT_SAVINGS_SPLIT,
  DEFAULT_SETTINGS,
  SUBCATEGORY_META,
} from './constants'
import type {
  BudgetProfile,
  CategoryId,
  Expense,
  FinancialSettings,
  PaymentMethod,
  SubcategoryId,
} from '../types'
import { currentMonthKey, monthDateISO, safeNumber, todayISO, uid } from './utils'

export function createProfile(input: {
  name: string
  settings?: Partial<FinancialSettings>
  percentages?: Partial<BudgetProfile['percentages']>
  savingsSplit?: Partial<BudgetProfile['savingsSplit']>
  donationMode?: BudgetProfile['donationMode']
  donationAmount?: number
}): BudgetProfile {
  const now = new Date().toISOString()
  return {
    id: uid('profile'),
    name: input.name.trim() || 'Mon profil',
    createdAt: now,
    updatedAt: now,
    settings: {
      ...DEFAULT_SETTINGS,
      ...input.settings,
      salary: Math.max(0, safeNumber(input.settings?.salary, DEFAULT_SETTINGS.salary)),
      otherIncome: Math.max(0, safeNumber(input.settings?.otherIncome, 0)),
    },
    percentages: { ...DEFAULT_PERCENTAGES, ...input.percentages },
    savingsSplit: { ...DEFAULT_SAVINGS_SPLIT, ...input.savingsSplit },
    donationMode: input.donationMode ?? 'auto',
    donationAmount: Math.max(0, safeNumber(input.donationAmount, 0)),
    expenses: [],
    archives: [],
  }
}

export function createExpense(input: {
  category: CategoryId
  subcategory: SubcategoryId
  amount: number
  description: string
  date?: string
  paymentMethod?: PaymentMethod
}): Expense {
  const now = new Date().toISOString()
  return {
    id: uid('expense'),
    date: input.date || todayISO(),
    category: input.category,
    subcategory: input.subcategory,
    description: input.description.trim(),
    amount: Math.max(0, safeNumber(input.amount)),
    paymentMethod: input.paymentMethod ?? 'card',
    createdAt: now,
    updatedAt: now,
  }
}

export function isSubcategoryVisible(subcategory: SubcategoryId, settings: FinancialSettings): boolean {
  switch (subcategory) {
    case 'rent':
      return settings.housingStatus === 'tenant'
    case 'mortgage':
      return settings.housingStatus === 'owner' && settings.mortgageStatus === 'with_mortgage'
    case 'fuel':
    case 'car_insurance':
    case 'car_maintenance':
      return settings.transportStatus === 'motorized'
    default:
      return true
  }
}

export function getVisibleSubcategories(
  settings: FinancialSettings,
  category?: CategoryId,
): SubcategoryId[] {
  return (Object.keys(SUBCATEGORY_META) as SubcategoryId[]).filter((sub) => {
    if (category && SUBCATEGORY_META[sub].category !== category) return false
    return isSubcategoryVisible(sub, settings)
  })
}

export function isExpenseVisible(expense: Expense, settings: FinancialSettings): boolean {
  return (
    SUBCATEGORY_META[expense.subcategory]?.category === expense.category &&
    isSubcategoryVisible(expense.subcategory, settings)
  )
}

export interface FixedCharge {
  category: CategoryId
  subcategory: SubcategoryId
  amount: number
  labelKey: string
}

export function getFixedCharges(settings: FinancialSettings): FixedCharge[] {
  const charges: FixedCharge[] = []

  if (settings.housingStatus === 'tenant' && settings.rent > 0) {
    charges.push({
      category: 'housing',
      subcategory: 'rent',
      amount: settings.rent,
      labelKey: 'sub.rent',
    })
  }

  if (
    settings.housingStatus === 'owner' &&
    settings.mortgageStatus === 'with_mortgage' &&
    settings.mortgagePayment > 0
  ) {
    charges.push({
      category: 'housing',
      subcategory: 'mortgage',
      amount: settings.mortgagePayment,
      labelKey: 'sub.mortgage',
    })
  }

  if (settings.transportStatus === 'motorized') {
    if (settings.fuel > 0) {
      charges.push({
        category: 'transport',
        subcategory: 'fuel',
        amount: settings.fuel,
        labelKey: 'sub.fuel',
      })
    }
    if (settings.carInsurance > 0) {
      charges.push({
        category: 'transport',
        subcategory: 'car_insurance',
        amount: settings.carInsurance,
        labelKey: 'sub.car_insurance',
      })
    }
    if (settings.carMaintenance > 0) {
      charges.push({
        category: 'transport',
        subcategory: 'car_maintenance',
        amount: settings.carMaintenance,
        labelKey: 'sub.car_maintenance',
      })
    }
  }

  if (settings.publicTransport > 0) {
    charges.push({
      category: 'transport',
      subcategory: 'public_transport',
      amount: settings.publicTransport,
      labelKey: 'sub.public_transport',
    })
  }

  return charges
}

export function expenseDateForMonth(month: string, preferredDay = 1): string {
  const today = new Date()
  const day =
    month === currentMonthKey()
      ? Math.min(today.getDate(), 28)
      : Math.min(preferredDay, 28)
  return monthDateISO(month, day)
}

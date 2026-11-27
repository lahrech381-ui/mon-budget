export type Language = 'fr' | 'ar'

export type HousingStatus = 'tenant' | 'owner'
export type MortgageStatus = 'with_mortgage' | 'without_mortgage'
export type TransportStatus = 'motorized' | 'non_motorized'

export type CategoryId = 'housing' | 'transport' | 'leisure' | 'savings' | 'donation'

export type SubcategoryId =
  | 'rent'
  | 'mortgage'
  | 'groceries'
  | 'water'
  | 'electricity'
  | 'fuel'
  | 'car_insurance'
  | 'car_maintenance'
  | 'public_transport'
  | 'shopping'
  | 'dining'
  | 'travel'
  | 'phone_internet'
  | 'subscriptions'
  | 'emergency_savings'
  | 'long_term_savings'
  | 'donations'

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'check' | 'other'

export type DonationMode = 'auto' | 'manual'

export interface FinancialSettings {
  salary: number
  currency: string
  otherIncome: number
  housingStatus: HousingStatus
  rent: number
  mortgageStatus: MortgageStatus
  mortgagePayment: number
  transportStatus: TransportStatus
  fuel: number
  carInsurance: number
  carMaintenance: number
  publicTransport: number
}

export interface CategoryPercentages {
  housing: number
  transport: number
  leisure: number
  savings: number
  donation: number
}

export interface SavingsSplit {
  emergency: number
  longTerm: number
}

export interface Expense {
  id: string
  date: string
  category: CategoryId
  subcategory: SubcategoryId
  description: string
  amount: number
  paymentMethod: PaymentMethod
  createdAt: string
  updatedAt: string
}

export interface MonthlyArchive {
  id: string
  month: string
  closedAt: string
  salary: number
  otherIncome: number
  expenses: number
  savings: number
  remaining: number
  byCategory: Record<CategoryId, number>
}

export interface BudgetProfile {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  settings: FinancialSettings
  percentages: CategoryPercentages
  savingsSplit: SavingsSplit
  donationMode: DonationMode
  donationAmount: number
  expenses: Expense[]
  archives: MonthlyArchive[]
}

export interface AppState {
  version: number
  language: Language
  activeProfileId: string
  selectedMonth: string
  profiles: BudgetProfile[]
}

export interface CategoryBreakdown {
  id: CategoryId
  percentage: number
  budget: number
  actual: number
  remaining: number
  ratio: number
  status: 'ok' | 'warning' | 'exceeded'
}

export interface BudgetSummary {
  salary: number
  otherIncome: number
  totalIncome: number
  totalBudget: number
  totalActual: number
  spending: number
  savings: number
  donation: number
  remaining: number
  consumptionRate: number
  savingsRate: number
  categories: CategoryBreakdown[]
  overspent: CategoryBreakdown[]
  warnings: CategoryBreakdown[]
  emergencyBudget: number
  longTermBudget: number
}

export type PageId =
  | 'dashboard'
  | 'expenses'
  | 'budget'
  | 'reports'
  | 'simulator'
  | 'profiles'
  | 'settings'

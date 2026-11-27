import type {
  CategoryId,
  CategoryPercentages,
  FinancialSettings,
  PaymentMethod,
  SavingsSplit,
  SubcategoryId,
} from '../types'

export const CATEGORY_ORDER: CategoryId[] = ['housing', 'transport', 'leisure', 'savings', 'donation']

export const CATEGORY_COLORS: Record<CategoryId, string> = {
  housing: '#0b1f33',
  transport: '#059670',
  leisure: '#e5b45b',
  savings: '#477897',
  donation: '#e46b5d',
}

export const CATEGORY_SOFT_COLORS: Record<CategoryId, string> = {
  housing: '#e4ecf2',
  transport: '#d1fae9',
  leisure: '#fbf0da',
  savings: '#e4ecf2',
  donation: '#fbe9e6',
}

export const CATEGORY_META: Record<
  CategoryId,
  { labelKey: string; subcategories: SubcategoryId[] }
> = {
  housing: {
    labelKey: 'category.housing',
    subcategories: ['rent', 'mortgage', 'groceries', 'water', 'electricity'],
  },
  transport: {
    labelKey: 'category.transport',
    subcategories: ['fuel', 'car_insurance', 'car_maintenance', 'public_transport'],
  },
  leisure: {
    labelKey: 'category.leisure',
    subcategories: ['shopping', 'dining', 'travel', 'phone_internet', 'subscriptions'],
  },
  savings: {
    labelKey: 'category.savings',
    subcategories: ['emergency_savings', 'long_term_savings'],
  },
  donation: {
    labelKey: 'category.donation',
    subcategories: ['donations'],
  },
}

export const SUBCATEGORY_META: Record<
  SubcategoryId,
  { category: CategoryId; labelKey: string }
> = {
  rent: { category: 'housing', labelKey: 'sub.rent' },
  mortgage: { category: 'housing', labelKey: 'sub.mortgage' },
  groceries: { category: 'housing', labelKey: 'sub.groceries' },
  water: { category: 'housing', labelKey: 'sub.water' },
  electricity: { category: 'housing', labelKey: 'sub.electricity' },
  fuel: { category: 'transport', labelKey: 'sub.fuel' },
  car_insurance: { category: 'transport', labelKey: 'sub.car_insurance' },
  car_maintenance: { category: 'transport', labelKey: 'sub.car_maintenance' },
  public_transport: { category: 'transport', labelKey: 'sub.public_transport' },
  shopping: { category: 'leisure', labelKey: 'sub.shopping' },
  dining: { category: 'leisure', labelKey: 'sub.dining' },
  travel: { category: 'leisure', labelKey: 'sub.travel' },
  phone_internet: { category: 'leisure', labelKey: 'sub.phone_internet' },
  subscriptions: { category: 'leisure', labelKey: 'sub.subscriptions' },
  emergency_savings: { category: 'savings', labelKey: 'sub.emergency_savings' },
  long_term_savings: { category: 'savings', labelKey: 'sub.long_term_savings' },
  donations: { category: 'donation', labelKey: 'sub.donations' },
}

export const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'transfer', 'check', 'other']

export const PAYMENT_LABEL_KEYS: Record<PaymentMethod, string> = {
  cash: 'payment.cash',
  card: 'payment.card',
  transfer: 'payment.transfer',
  check: 'payment.check',
  other: 'payment.other',
}

export const CURRENCIES = [
  { code: 'MAD', labelFr: 'Dirham marocain', labelAr: 'الدرهم المغربي' },
  { code: 'EUR', labelFr: 'Euro', labelAr: 'اليورو' },
  { code: 'USD', labelFr: 'Dollar américain', labelAr: 'الدولار الأمريكي' },
  { code: 'GBP', labelFr: 'Livre sterling', labelAr: 'الجنيه الإسترليني' },
  { code: 'SAR', labelFr: 'Riyal saoudien', labelAr: 'الريال السعودي' },
  { code: 'AED', labelFr: 'Dirham des Émirats', labelAr: 'درهم الإمارات' },
  { code: 'TND', labelFr: 'Dinar tunisien', labelAr: 'الدينار التونسي' },
  { code: 'DZD', labelFr: 'Dinar algérien', labelAr: 'الدينار الجزائري' },
  { code: 'CAD', labelFr: 'Dollar canadien', labelAr: 'الدولار الكندي' },
  { code: 'CHF', labelFr: 'Franc suisse', labelAr: 'الفرنك السويسري' },
]

export const DEFAULT_PERCENTAGES: CategoryPercentages = {
  housing: 50,
  transport: 15,
  leisure: 10,
  savings: 20,
  donation: 5,
}

export const DEFAULT_SAVINGS_SPLIT: SavingsSplit = {
  emergency: 50,
  longTerm: 50,
}

export const DEFAULT_SETTINGS: FinancialSettings = {
  salary: 10000,
  currency: 'MAD',
  otherIncome: 0,
  housingStatus: 'tenant',
  rent: 3000,
  mortgageStatus: 'without_mortgage',
  mortgagePayment: 0,
  transportStatus: 'motorized',
  fuel: 500,
  carInsurance: 250,
  carMaintenance: 150,
  publicTransport: 100,
}

export const CHART_FALLBACK_COLOR = '#94a3b8'

export const STORAGE_KEY = 'mon-budget.state.v1'
export const STORAGE_BACKUP_KEY = 'mon-budget.backup.v1'

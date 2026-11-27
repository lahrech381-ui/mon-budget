import { addMonths, currentMonthKey, monthDateISO, uid } from './utils'
import { createExpense, createProfile } from './profile'
import type { AppState, BudgetProfile, CategoryId, PaymentMethod, SubcategoryId } from '../types'
import { DEFAULT_PERCENTAGES } from './constants'

interface SeedExpense {
  category: CategoryId
  subcategory: SubcategoryId
  description: string
  amount: number
  day: number
  method?: PaymentMethod
}

function seedMonth(profile: BudgetProfile, month: string, expenses: SeedExpense[], variation = 0) {
  for (const item of expenses) {
    const amount = Math.max(0, Math.round(item.amount * (1 + variation)))
    profile.expenses.push(
      createExpense({
        category: item.category,
        subcategory: item.subcategory,
        description: item.description,
        amount,
        date: monthDateISO(month, item.day),
        paymentMethod: item.method ?? 'card',
      }),
    )
  }
}

export function createDemoState(language: AppState['language'] = 'fr'): AppState {
  const current = currentMonthKey()
  const tenant = createProfile({
    name: 'Salarié locataire',
    settings: {
      salary: 10000,
      currency: 'MAD',
      otherIncome: 0,
      housingStatus: 'tenant',
      rent: 3000,
      mortgageStatus: 'without_mortgage',
      mortgagePayment: 0,
      transportStatus: 'motorized',
      fuel: 520,
      carInsurance: 250,
      carMaintenance: 160,
      publicTransport: 100,
    },
  })

  const tenantBase: SeedExpense[] = [
    { category: 'housing', subcategory: 'rent', description: 'Loyer appartement', amount: 3000, day: 2, method: 'transfer' },
    { category: 'housing', subcategory: 'groceries', description: 'Courses du mois', amount: 1350, day: 5 },
    { category: 'housing', subcategory: 'water', description: 'Facture eau', amount: 180, day: 8, method: 'transfer' },
    { category: 'housing', subcategory: 'electricity', description: 'Facture électricité', amount: 320, day: 10, method: 'transfer' },
    { category: 'transport', subcategory: 'fuel', description: 'Carburant', amount: 520, day: 4 },
    { category: 'transport', subcategory: 'car_insurance', description: 'Assurance auto (mensualisée)', amount: 250, day: 3, method: 'transfer' },
    { category: 'transport', subcategory: 'car_maintenance', description: 'Entretien et lavage', amount: 160, day: 15 },
    { category: 'transport', subcategory: 'public_transport', description: 'Tramway', amount: 100, day: 3 },
    { category: 'leisure', subcategory: 'shopping', description: 'Vêtements et maison', amount: 480, day: 12 },
    { category: 'leisure', subcategory: 'dining', description: 'Restaurants et cafés', amount: 350, day: 14 },
    { category: 'leisure', subcategory: 'phone_internet', description: 'Forfait mobile + fibre', amount: 200, day: 6, method: 'transfer' },
    { category: 'leisure', subcategory: 'subscriptions', description: 'Streaming et applications', amount: 120, day: 7 },
    { category: 'savings', subcategory: 'emergency_savings', description: 'Virement épargne de précaution', amount: 1000, day: 2, method: 'transfer' },
    { category: 'savings', subcategory: 'long_term_savings', description: 'Épargne projet long terme', amount: 800, day: 2, method: 'transfer' },
    { category: 'donation', subcategory: 'donations', description: 'Dons mensuels', amount: 500, day: 3, method: 'cash' },
  ]

  for (let offset = 0; offset < 5; offset += 1) {
    const month = addMonths(current, -offset)
    const variation = offset === 0 ? 0 : offset === 1 ? -0.08 : offset === 2 ? 0.06 : offset === 3 ? -0.03 : 0.04
    const monthly = tenantBase.map((item) => ({ ...item }))
    if (offset === 1) {
      monthly.find((item) => item.subcategory === 'shopping')!.amount = 310
      monthly.find((item) => item.subcategory === 'dining')!.amount = 270
    }
    if (offset === 2) {
      monthly.find((item) => item.subcategory === 'fuel')!.amount = 680
      monthly.find((item) => item.subcategory === 'car_maintenance')!.amount = 420
    }
    seedMonth(tenant, month, monthly, variation)
  }

  const owner = createProfile({
    name: 'Propriétaire avec crédit',
    settings: {
      salary: 14000,
      currency: 'MAD',
      otherIncome: 1500,
      housingStatus: 'owner',
      rent: 0,
      mortgageStatus: 'with_mortgage',
      mortgagePayment: 4000,
      transportStatus: 'non_motorized',
      fuel: 0,
      carInsurance: 0,
      carMaintenance: 0,
      publicTransport: 200,
    },
    percentages: {
      housing: 45,
      transport: 20,
      leisure: 10,
      savings: 20,
      donation: 5,
    },
    savingsSplit: { emergency: 60, longTerm: 40 },
    donationMode: 'manual',
    donationAmount: 700,
  })

  const ownerBase: SeedExpense[] = [
    { category: 'housing', subcategory: 'mortgage', description: 'Crédit immobilier', amount: 4000, day: 1, method: 'transfer' },
    { category: 'housing', subcategory: 'groceries', description: 'Courses familiales', amount: 1800, day: 6 },
    { category: 'housing', subcategory: 'water', description: 'Facture eau', amount: 220, day: 9, method: 'transfer' },
    { category: 'housing', subcategory: 'electricity', description: 'Facture électricité', amount: 420, day: 11, method: 'transfer' },
    { category: 'transport', subcategory: 'public_transport', description: 'Abonnement bus', amount: 200, day: 2 },
    { category: 'leisure', subcategory: 'shopping', description: 'Maison et équipement', amount: 500, day: 13 },
    { category: 'leisure', subcategory: 'dining', description: 'Sorties en famille', amount: 400, day: 16 },
    { category: 'leisure', subcategory: 'travel', description: 'Week-end en famille', amount: 800, day: 20 },
    { category: 'leisure', subcategory: 'phone_internet', description: 'Internet et mobiles', amount: 250, day: 7, method: 'transfer' },
    { category: 'leisure', subcategory: 'subscriptions', description: 'Abonnements', amount: 150, day: 8 },
    { category: 'savings', subcategory: 'emergency_savings', description: 'Fonds d’urgence', amount: 1500, day: 2, method: 'transfer' },
    { category: 'savings', subcategory: 'long_term_savings', description: 'Investissement long terme', amount: 1300, day: 2, method: 'transfer' },
    { category: 'donation', subcategory: 'donations', description: 'Don mensuel', amount: 700, day: 4, method: 'transfer' },
  ]

  for (let offset = 0; offset < 4; offset += 1) {
    const month = addMonths(current, -offset)
    seedMonth(owner, month, ownerBase, offset === 0 ? 0 : offset === 1 ? 0.04 : offset === 2 ? -0.05 : 0.02)
  }

  return {
    version: 1,
    language,
    activeProfileId: tenant.id,
    selectedMonth: current,
    profiles: [tenant, owner],
  }
}

export function createEmptyState(language: AppState['language'] = 'fr'): AppState {
  return {
    version: 1,
    language,
    activeProfileId: '',
    selectedMonth: currentMonthKey(),
    profiles: [],
  }
}

export function createBlankProfileState(language: AppState['language'] = 'fr'): AppState {
  const profile = createProfile({
    name: language === 'ar' ? 'ميزانيتي' : 'Mon budget',
    settings: {
      salary: 0,
      currency: 'MAD',
      otherIncome: 0,
      housingStatus: 'tenant',
      rent: 0,
      mortgageStatus: 'without_mortgage',
      mortgagePayment: 0,
      transportStatus: 'non_motorized',
      fuel: 0,
      carInsurance: 0,
      carMaintenance: 0,
      publicTransport: 0,
    },
    percentages: { ...DEFAULT_PERCENTAGES },
  })
  profile.expenses = []
  return {
    version: 1,
    language,
    activeProfileId: profile.id,
    selectedMonth: currentMonthKey(),
    profiles: [profile],
  }
}

export function demoExpenseId(): string {
  return uid('demo')
}

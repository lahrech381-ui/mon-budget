import { describe, expect, it } from 'vitest'
import { createExpense, createProfile, getFixedCharges, getVisibleSubcategories, isExpenseVisible } from './profile'
import {
  categoryBudget,
  computeBudgetSummary,
  donationSuggestedAmount,
  expensesForMonth,
  getAnnualTotals,
  getBudgetInsights,
  getMonthlyHistory,
  ratesAreValid,
  savingsSplitIsValid,
  simulateBudgetSummary,
  totalRates,
} from './calculations'
import { DEFAULT_PERCENTAGES } from './constants'
import type { BudgetProfile, CategoryPercentages } from '../types'

const MONTH = '2026-03'

function add(
  profile: BudgetProfile,
  category: Parameters<typeof createExpense>[0]['category'],
  subcategory: Parameters<typeof createExpense>[0]['subcategory'],
  amount: number,
  day = 5,
) {
  profile.expenses.push(
    createExpense({
      category,
      subcategory,
      amount,
      description: `${subcategory} ${amount}`,
      date: `${MONTH}-${String(day).padStart(2, '0')}`,
    }),
  )
  return profile
}

function tenant(withCar: boolean): BudgetProfile {
  return createProfile({
    name: withCar ? 'Locataire motorisé' : 'Locataire sans voiture',
    settings: {
      salary: 10000,
      currency: 'MAD',
      otherIncome: 0,
      housingStatus: 'tenant',
      rent: 3000,
      mortgageStatus: 'without_mortgage',
      mortgagePayment: 0,
      transportStatus: withCar ? 'motorized' : 'non_motorized',
      fuel: withCar ? 500 : 0,
      carInsurance: withCar ? 250 : 0,
      carMaintenance: withCar ? 150 : 0,
      publicTransport: 100,
    },
  })
}

function owner(withMortgage: boolean, withCar: boolean): BudgetProfile {
  return createProfile({
    name: 'Propriétaire',
    settings: {
      salary: 14000,
      currency: 'MAD',
      otherIncome: 1500,
      housingStatus: 'owner',
      rent: 0,
      mortgageStatus: withMortgage ? 'with_mortgage' : 'without_mortgage',
      mortgagePayment: withMortgage ? 4000 : 0,
      transportStatus: withCar ? 'motorized' : 'non_motorized',
      fuel: withCar ? 600 : 0,
      carInsurance: withCar ? 300 : 0,
      carMaintenance: withCar ? 200 : 0,
      publicTransport: 200,
    },
  })
}

describe('règles de visibilité des dépenses', () => {
  it('locataire avec voiture : loyer, voiture et transport public visibles, pas de crédit', () => {
    const profile = tenant(true)
    const visible = getVisibleSubcategories(profile.settings)
    expect(visible).toContain('rent')
    expect(visible).not.toContain('mortgage')
    expect(visible).toEqual(expect.arrayContaining(['fuel', 'car_insurance', 'car_maintenance', 'public_transport']))
  })

  it('locataire sans voiture : dépenses automobiles masquées, transport public visible', () => {
    const profile = tenant(false)
    const visible = getVisibleSubcategories(profile.settings)
    expect(visible).toContain('rent')
    expect(visible).toContain('public_transport')
    expect(visible).not.toContain('fuel')
    expect(visible).not.toContain('car_insurance')
    expect(visible).not.toContain('car_maintenance')
  })

  it('propriétaire avec crédit et voiture : crédit visible, loyer masqué', () => {
    const profile = owner(true, true)
    const visible = getVisibleSubcategories(profile.settings)
    expect(visible).toContain('mortgage')
    expect(visible).not.toContain('rent')
    expect(visible).toEqual(expect.arrayContaining(['fuel', 'car_insurance', 'car_maintenance']))
  })

  it('propriétaire sans crédit ni voiture : ni loyer ni crédit ni voiture, transport public visible', () => {
    const profile = owner(false, false)
    const visible = getVisibleSubcategories(profile.settings)
    expect(visible).not.toContain('rent')
    expect(visible).not.toContain('mortgage')
    expect(visible).not.toContain('fuel')
    expect(visible).toContain('public_transport')
  })

  it('les charges fixes respectent le profil', () => {
    const tenantCharges = getFixedCharges(tenant(true).settings)
    expect(tenantCharges.map((charge) => charge.subcategory)).toEqual(
      expect.arrayContaining(['rent', 'fuel', 'car_insurance', 'car_maintenance', 'public_transport']),
    )
    expect(tenantCharges.map((charge) => charge.subcategory)).not.toContain('mortgage')

    const ownerCharges = getFixedCharges(owner(true, false).settings)
    expect(ownerCharges.map((charge) => charge.subcategory)).toContain('mortgage')
    expect(ownerCharges.map((charge) => charge.subcategory)).not.toContain('rent')
    expect(ownerCharges.map((charge) => charge.subcategory)).not.toContain('fuel')
  })
})

describe('moteur de calcul du budget', () => {
  it('calcule les enveloppes par défaut sur le salaire net', () => {
    const profile = tenant(true)
    const summary = computeBudgetSummary(profile, MONTH)
    expect(summary.totalIncome).toBe(10000)
    expect(categoryBudget(profile, 'housing')).toBe(5000)
    expect(categoryBudget(profile, 'transport')).toBe(1500)
    expect(categoryBudget(profile, 'leisure')).toBe(1000)
    expect(categoryBudget(profile, 'savings')).toBe(2000)
    expect(categoryBudget(profile, 'donation')).toBe(500)
    expect(summary.totalBudget).toBe(10000)
  })

  it('applique des pourcentages personnalisés sans les modifier automatiquement', () => {
    const profile = tenant(true)
    profile.percentages = { housing: 45, transport: 20, leisure: 10, savings: 20, donation: 5 }
    const summary = computeBudgetSummary(profile, MONTH)
    expect(summary.categories.find((item) => item.id === 'housing')?.budget).toBe(4500)
    expect(summary.categories.find((item) => item.id === 'transport')?.budget).toBe(2000)
    expect(profile.percentages).toEqual({ housing: 45, transport: 20, leisure: 10, savings: 20, donation: 5 })
    expect(totalRates(profile.percentages)).toBe(100)
  })

  it('valide un total de 100 % uniquement', () => {
    const valid: CategoryPercentages = { housing: 50, transport: 15, leisure: 10, savings: 20, donation: 5 }
    expect(ratesAreValid(valid)).toBe(true)
    expect(ratesAreValid({ ...valid, housing: 55 })).toBe(false)
    expect(ratesAreValid({ ...DEFAULT_PERCENTAGES, donation: 0 })).toBe(false)
  })

  it('valide la répartition de l’épargne', () => {
    const profile = tenant(true)
    expect(savingsSplitIsValid(profile)).toBe(true)
    expect(savingsSplitIsValid({ savingsSplit: { emergency: 70, longTerm: 40 } })).toBe(false)
  })

  it('exclut les dépenses masquées de tous les calculs', () => {
    const profile = tenant(false)
    add(profile, 'transport', 'fuel', 800)
    add(profile, 'transport', 'public_transport', 100)
    const summary = computeBudgetSummary(profile, MONTH)
    expect(expensesForMonth(profile, MONTH)).toHaveLength(1)
    expect(expensesForMonth(profile, MONTH, { includeHidden: true })).toHaveLength(2)
    expect(summary.categories.find((item) => item.id === 'transport')?.actual).toBe(100)
    expect(isExpenseVisible(profile.expenses[0], profile.settings)).toBe(false)
  })

  it('détecte un dépassement de catégorie', () => {
    const profile = tenant(true)
    add(profile, 'leisure', 'dining', 1200)
    const summary = computeBudgetSummary(profile, MONTH)
    const leisure = summary.categories.find((item) => item.id === 'leisure')
    expect(leisure?.status).toBe('exceeded')
    expect(leisure?.remaining).toBe(-200)
    expect(summary.overspent.map((item) => item.id)).toContain('leisure')
    expect(summary.spending).toBe(1200)
    expect(summary.remaining).toBe(8800)
    const insights = getBudgetInsights(profile, summary)
    expect(insights.some((insight) => insight.code === 'overspent')).toBe(true)
  })

  it('signale une enveloppe presque épuisée à partir de 80 %', () => {
    const profile = tenant(true)
    add(profile, 'leisure', 'shopping', 850)
    const summary = computeBudgetSummary(profile, MONTH)
    expect(summary.categories.find((item) => item.id === 'leisure')?.status).toBe('warning')
    expect(summary.warnings.map((item) => item.id)).toContain('leisure')
  })

  it('calcule épargne, don, reste et taux de consommation', () => {
    const profile = tenant(true)
    add(profile, 'housing', 'rent', 3000)
    add(profile, 'housing', 'groceries', 1200)
    add(profile, 'transport', 'fuel', 600)
    add(profile, 'savings', 'emergency_savings', 1000)
    add(profile, 'donation', 'donations', 500)
    const summary = computeBudgetSummary(profile, MONTH)
    expect(summary.savings).toBe(1000)
    expect(summary.donation).toBe(500)
    expect(summary.spending).toBe(5300)
    expect(summary.totalActual).toBe(6300)
    expect(summary.remaining).toBe(3700)
    expect(summary.consumptionRate).toBeCloseTo(53)
    expect(summary.savingsRate).toBeCloseTo(10)
    expect(summary.emergencyBudget).toBe(1000)
    expect(summary.longTermBudget).toBe(1000)
  })

  it('utilise le montant manuel de donation quand il est configuré', () => {
    const profile = tenant(true)
    profile.donationMode = 'manual'
    profile.donationAmount = 700
    expect(donationSuggestedAmount(profile)).toBe(700)
    profile.donationMode = 'auto'
    expect(donationSuggestedAmount(profile)).toBe(500)
  })

  it('simule un salaire et des taux sans toucher aux données réelles', () => {
    const profile = tenant(true)
    const simulated = simulateBudgetSummary(profile, MONTH, 12000, {
      housing: 40,
      transport: 20,
      leisure: 15,
      savings: 20,
      donation: 5,
    })
    expect(simulated.salary).toBe(12000)
    expect(simulated.categories.find((item) => item.id === 'housing')?.budget).toBe(4800)
    expect(profile.settings.salary).toBe(10000)
    expect(profile.percentages.housing).toBe(50)
  })

  it('conserve l’historique des mois et calcule les totaux annuels', () => {
    const profile = tenant(true)
    add(profile, 'housing', 'rent', 3000)
    profile.expenses.push(
      createExpense({
        category: 'housing',
        subcategory: 'rent',
        amount: 3000,
        description: 'Loyer février',
        date: '2026-02-02',
      }),
    )
    const history = getMonthlyHistory(profile, MONTH)
    expect(history.map((point) => point.month)).toEqual(['2026-02', '2026-03'])
    const totals = getAnnualTotals(profile, 2026)
    expect(totals.actual).toBe(6000)
    expect(totals.months).toBe(2)
  })
})

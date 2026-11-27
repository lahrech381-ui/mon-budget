import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Building2,
  BusFront,
  Car,
  Check,
  CircleDollarSign,
  Globe2,
  HandHeart,
  Home,
  Info,
  KeyRound,
  Landmark,
  PiggyBank,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  UserRound,
  WalletCards,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { Select } from '../components/ui/Select'
import { Slider } from '../components/ui/Slider'
import { OptionCard } from '../components/OptionCard'
import { CategoryIcon } from '../components/CategoryIcon'
import { Logo } from '../components/Logo'
import { CATEGORY_META, CATEGORY_ORDER, CURRENCIES, DEFAULT_PERCENTAGES, DEFAULT_SAVINGS_SPLIT, DEFAULT_SETTINGS } from '../lib/constants'
import { createProfile } from '../lib/profile'
import { donationSuggestedAmount, savingsSplitIsValid, savingsSplitTotal, totalRates } from '../lib/calculations'
import type { BudgetProfile, CategoryId, FinancialSettings, Language } from '../types'
import { cn, formatCurrency, formatNumber, safeCurrency, safeNumber } from '../lib/utils'

interface SetupPageProps {
  mode: 'create' | 'edit'
  onComplete: () => void
  onCancel: () => void
}

interface Draft {
  name: string
  settings: FinancialSettings
  percentages: BudgetProfile['percentages']
  savingsSplit: BudgetProfile['savingsSplit']
  donationMode: BudgetProfile['donationMode']
  donationAmount: number
}

const STEP_KEYS = [
  { label: 'onboarding.step.finance', icon: WalletCards },
  { label: 'onboarding.step.housing', icon: Home },
  { label: 'onboarding.step.transport', icon: BusFront },
  { label: 'onboarding.step.rates', icon: SlidersHorizontal },
  { label: 'onboarding.step.goals', icon: Target },
] as const

function initialDraft(profile: BudgetProfile | null, language: Language): Draft {
  if (profile) {
    return {
      name: profile.name,
      settings: { ...profile.settings },
      percentages: { ...profile.percentages },
      savingsSplit: { ...profile.savingsSplit },
      donationMode: profile.donationMode,
      donationAmount: profile.donationAmount,
    }
  }
  return {
    name: language === 'ar' ? 'ميزانيتي' : 'Mon budget',
    settings: {
      ...DEFAULT_SETTINGS,
      salary: 0,
      otherIncome: 0,
      rent: 0,
      mortgagePayment: 0,
      fuel: 0,
      carInsurance: 0,
      carMaintenance: 0,
      publicTransport: 0,
    },
    percentages: { ...DEFAULT_PERCENTAGES },
    savingsSplit: { ...DEFAULT_SAVINGS_SPLIT },
    donationMode: 'auto',
    donationAmount: 0,
  }
}

export function SetupPage({ mode, onComplete, onCancel }: SetupPageProps) {
  const {
    t,
    language,
    setLanguage,
    activeProfile,
    addProfile,
    updateProfileConfiguration,
    toast,
  } = useApp()
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(() => initialDraft(mode === 'edit' ? activeProfile : null, language))
  const [errors, setErrors] = useState<Record<string, string>>({})

  const currency = safeCurrency(draft.settings.currency)
  const customCurrency = !CURRENCIES.some((item) => item.code === currency)
  const [currencyMode, setCurrencyMode] = useState(customCurrency ? 'OTHER' : currency)
  const [customCode, setCustomCode] = useState(customCurrency ? currency : '')

  const ratesTotal = totalRates(draft.percentages)
  const splitTotal = savingsSplitTotal(draft)
  const salary = draft.settings.salary
  const isLastStep = step === STEP_KEYS.length - 1

  const liveDonation = useMemo(() => {
    if (draft.donationMode === 'manual') return draft.donationAmount
    return (salary * draft.percentages.donation) / 100
  }, [draft.donationMode, draft.donationAmount, salary, draft.percentages.donation])

  function updateSetting<K extends keyof FinancialSettings>(key: K, value: FinancialSettings[K]) {
    setDraft((current) => ({ ...current, settings: { ...current.settings, [key]: value } }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function updatePercentage(category: CategoryId, value: number) {
    setDraft((current) => ({
      ...current,
      percentages: { ...current.percentages, [category]: Math.max(0, Math.min(100, value)) },
    }))
  }

  function validateStep(currentStep: number): boolean {
    const next: Record<string, string> = {}
    if (currentStep === 0) {
      if (!draft.name.trim()) next.name = t('onboarding.validation.name')
      if (!Number.isFinite(draft.settings.salary) || draft.settings.salary <= 0) {
        next.salary = t('onboarding.validation.salary')
      }
      if (!/^[A-Z]{3}$/.test(currency)) next.currency = t('onboarding.validation.currency')
    }
    if (currentStep === 1) {
      if (draft.settings.housingStatus === 'tenant' && draft.settings.rent < 0) {
        next.rent = t('validation.amount')
      }
      if (
        draft.settings.housingStatus === 'owner' &&
        draft.settings.mortgageStatus === 'with_mortgage' &&
        draft.settings.mortgagePayment < 0
      ) {
        next.mortgage = t('validation.amount')
      }
    }
    if (currentStep === 2) {
      const carFields: (keyof FinancialSettings)[] = ['fuel', 'carInsurance', 'carMaintenance', 'publicTransport']
      for (const field of carFields) {
        if (safeNumber(draft.settings[field]) < 0) next[field] = t('validation.amount')
      }
    }
    if (currentStep === 3) {
      if (Math.abs(ratesTotal - 100) > 0.001) next.rates = t('onboarding.validation.rates')
    }
    if (currentStep === 4) {
      if (!savingsSplitIsValid(draft)) next.savings = t('onboarding.validation.savings')
      if (draft.donationMode === 'manual' && draft.donationAmount < 0) next.donation = t('validation.amount')
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function goNext() {
    if (!validateStep(step)) return
    if (step < STEP_KEYS.length - 1) {
      setStep((current) => current + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    finish()
  }

  function finish() {
    if (!validateStep(0) || !validateStep(3) || !validateStep(4)) {
      if (Math.abs(ratesTotal - 100) > 0.001) setStep(3)
      else if (!savingsSplitIsValid(draft)) setStep(4)
      else setStep(0)
      return
    }
    if (mode === 'edit' && activeProfile) {
      updateProfileConfiguration(activeProfile.id, draft)
      toast(t('toast.profileUpdated'))
    } else {
      const profile = createProfile({
        name: draft.name,
        settings: draft.settings,
        percentages: draft.percentages,
        savingsSplit: draft.savingsSplit,
        donationMode: draft.donationMode,
        donationAmount: draft.donationAmount,
      })
      addProfile(profile)
      toast(t('toast.profileCreated'))
    }
    onComplete()
  }

  function resetRates() {
    setDraft((current) => ({ ...current, percentages: { ...DEFAULT_PERCENTAGES } }))
    setErrors((current) => ({ ...current, rates: '' }))
  }

  const currencyOptions = CURRENCIES.map((item) => ({
    ...item,
    label: language === 'ar' ? item.labelAr : item.labelFr,
  }))

  return (
    <div className="min-h-dvh bg-sand">
      <header className="border-b border-navy-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Logo variant="light" onClick={onCancel} />
          <div className="flex items-center gap-2">
            <div className="flex h-9 items-center rounded-lg border border-navy-200 bg-white p-1">
              <Globe2 className="mx-1 h-3.5 w-3.5 text-navy-400" />
              <button
                type="button"
                onClick={() => setLanguage('fr')}
                className={cn(
                  'h-7 rounded-md px-2 text-[11px] font-extrabold',
                  language === 'fr' ? 'bg-navy-900 text-white' : 'text-navy-500',
                )}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={cn(
                  'h-7 rounded-md px-2 text-[11px] font-extrabold',
                  language === 'ar' ? 'bg-navy-900 text-white' : 'text-navy-500',
                )}
              >
                ع
              </button>
            </div>
            <Button variant="ghost" size="sm" onClick={onCancel}>
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:gap-8">
          <aside className="hidden lg:block">
            <div className="sticky top-8 overflow-hidden rounded-2xl bg-navy-950 p-5 text-white shadow-float">
              <div className="absolute inset-0 bg-grid opacity-30" />
              <div className="relative">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-500/15 px-2.5 py-1 text-[10px] font-bold text-pine-300">
                  <Sparkles className="h-3 w-3" />
                  {t('landing.badge')}
                </span>
                <h1 className="mt-4 text-balance text-xl font-extrabold leading-tight">{t('onboarding.title')}</h1>
                <p className="mt-2 text-xs leading-relaxed text-navy-300">{t('onboarding.subtitle')}</p>
                <div className="mt-6 space-y-1">
                  {STEP_KEYS.map((item, index) => {
                    const Icon = item.icon
                    const complete = index < step
                    const active = index === step
                    return (
                      <div
                        key={item.label}
                        className={cn(
                          'flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors',
                          active ? 'bg-white/10' : '',
                        )}
                      >
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold',
                            complete
                              ? 'bg-pine-500 text-navy-950'
                              : active
                                ? 'bg-white text-navy-900'
                                : 'bg-white/5 text-navy-400',
                          )}
                        >
                          {complete ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
                        </span>
                        <span className={cn('text-xs font-bold', active ? 'text-white' : complete ? 'text-pine-300' : 'text-navy-400')}>
                          {t(item.label)}
                        </span>
                        <span className="num ms-auto text-[10px] font-bold text-navy-500">0{index + 1}</span>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-6 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pine-400" />
                  <p className="text-[10px] leading-relaxed text-navy-300">{t('settings.privacyText')}</p>
                </div>
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex items-center gap-2 lg:hidden">
              <div className="flex flex-1 gap-1">
                {STEP_KEYS.map((item, index) => (
                  <span
                    key={item.label}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition-colors',
                      index <= step ? 'bg-pine-500' : 'bg-navy-200',
                    )}
                  />
                ))}
              </div>
              <span className="num text-[11px] font-bold text-navy-500">{step + 1}/5</span>
            </div>

            <div className="surface overflow-hidden">
              <div className="border-b border-navy-100 bg-white px-5 py-4 sm:px-7">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-pine-600">
                  {t('onboarding.step', { current: step + 1, total: STEP_KEYS.length })}
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-navy-900">
                  {step === 0 && t('onboarding.step.finance')}
                  {step === 1 && t('onboarding.housingQuestion')}
                  {step === 2 && t('onboarding.transportQuestion')}
                  {step === 3 && t('onboarding.ratesTitle')}
                  {step === 4 && t('onboarding.savingsTitle')}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-navy-500">
                  {step === 0 && t('onboarding.subtitle')}
                  {step === 1 && t('onboarding.housingRule')}
                  {step === 2 && t('onboarding.carRule')}
                  {step === 3 && t('onboarding.ratesSubtitle')}
                  {step === 4 && t('onboarding.savingsSubtitle')}
                </p>
              </div>

              <div className="px-5 py-6 sm:px-7">
                {step === 0 && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Label htmlFor="profile-name">{t('onboarding.profileName')}</Label>
                      <Input
                        id="profile-name"
                        value={draft.name}
                        onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                        placeholder={t('onboarding.profileNamePlaceholder')}
                        invalid={Boolean(errors.name)}
                      />
                      {errors.name && <p className="mt-1 text-xs font-medium text-coral">{errors.name}</p>}
                    </div>
                    <div>
                      <Label htmlFor="salary">{t('onboarding.salary')}</Label>
                      <div className="relative">
                        <Input
                          id="salary"
                          type="number"
                          min="0"
                          step="1"
                          inputMode="decimal"
                          placeholder="0"
                          value={draft.settings.salary || ''}
                          onChange={(event) => updateSetting('salary', safeNumber(event.target.value))}
                          invalid={Boolean(errors.salary)}
                          className="ps-10 num"
                        />
                        <CircleDollarSign className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                      </div>
                      {errors.salary ? (
                        <p className="mt-1 text-xs font-medium text-coral">{errors.salary}</p>
                      ) : (
                        <p className="mt-1 text-[11px] text-navy-400">{t('onboarding.salaryHint')}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="currency">{t('onboarding.currency')}</Label>
                      <Select
                        id="currency"
                        value={currencyMode}
                        onChange={(event) => {
                          const value = event.target.value
                          setCurrencyMode(value)
                          if (value === 'OTHER') {
                            updateSetting('currency', safeCurrency(customCode || 'MAD'))
                          } else {
                            updateSetting('currency', value)
                          }
                        }}
                      >
                        {currencyOptions.map((item) => (
                          <option key={item.code} value={item.code}>
                            {item.code} — {item.label}
                          </option>
                        ))}
                        <option value="OTHER">{t('onboarding.otherCurrency')}</option>
                      </Select>
                    </div>
                    {currencyMode === 'OTHER' && (
                      <div>
                        <Label htmlFor="custom-currency">{t('common.currencyCode')}</Label>
                        <Input
                          id="custom-currency"
                          value={customCode}
                          maxLength={3}
                          onChange={(event) => {
                            const value = event.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3)
                            setCustomCode(value)
                            if (value.length === 3) updateSetting('currency', value)
                          }}
                          placeholder="CHF"
                          invalid={Boolean(errors.currency)}
                          className="uppercase"
                        />
                      </div>
                    )}
                    <div className={currencyMode === 'OTHER' ? '' : 'sm:col-span-2'}>
                      <Label htmlFor="other-income">
                        {t('onboarding.otherIncome')} <span className="font-normal text-navy-400">({t('common.optional')})</span>
                      </Label>
                      <Input
                        id="other-income"
                        type="number"
                        min="0"
                        step="1"
                        inputMode="decimal"
                        placeholder="0"
                        value={draft.settings.otherIncome || ''}
                        onChange={(event) => updateSetting('otherIncome', safeNumber(event.target.value))}
                        className="num"
                      />
                      <p className="mt-1 text-[11px] text-navy-400">{t('onboarding.otherIncomeHint')}</p>
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <OptionCard
                        selected={draft.settings.housingStatus === 'tenant'}
                        onClick={() => updateSetting('housingStatus', 'tenant')}
                        title={t('onboarding.tenant')}
                        description={t('onboarding.tenantHint')}
                        icon={KeyRound}
                        badge="مستأجر"
                      />
                      <OptionCard
                        selected={draft.settings.housingStatus === 'owner'}
                        onClick={() => updateSetting('housingStatus', 'owner')}
                        title={t('onboarding.owner')}
                        description={t('onboarding.ownerHint')}
                        icon={Building2}
                        badge="مالك"
                      />
                    </div>

                    {draft.settings.housingStatus === 'tenant' && (
                      <div className="animate-fade-up rounded-2xl border border-pine-100 bg-pine-50/50 p-4">
                        <Label htmlFor="rent">{t('onboarding.rent')}</Label>
                        <div className="relative max-w-xs">
                          <Input
                            id="rent"
                            type="number"
                            min="0"
                            step="1"
                            value={draft.settings.rent || ''}
                            onChange={(event) => updateSetting('rent', safeNumber(event.target.value))}
                            className="num"
                            placeholder="0"
                          />
                          <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-navy-400">
                            {currency}
                          </span>
                        </div>
                      </div>
                    )}

                    {draft.settings.housingStatus === 'owner' && (
                      <div className="animate-fade-up space-y-4 rounded-2xl border border-navy-100 bg-navy-50/50 p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <OptionCard
                            selected={draft.settings.mortgageStatus === 'without_mortgage'}
                            onClick={() => updateSetting('mortgageStatus', 'without_mortgage')}
                            title={t('onboarding.ownerWithoutMortgage')}
                            icon={Home}
                          />
                          <OptionCard
                            selected={draft.settings.mortgageStatus === 'with_mortgage'}
                            onClick={() => updateSetting('mortgageStatus', 'with_mortgage')}
                            title={t('onboarding.ownerWithMortgage')}
                            icon={Landmark}
                          />
                        </div>
                        {draft.settings.mortgageStatus === 'with_mortgage' && (
                          <div>
                            <Label htmlFor="mortgage">{t('onboarding.mortgagePayment')}</Label>
                            <div className="relative max-w-xs">
                              <Input
                                id="mortgage"
                                type="number"
                                min="0"
                                step="1"
                                value={draft.settings.mortgagePayment || ''}
                                onChange={(event) => updateSetting('mortgagePayment', safeNumber(event.target.value))}
                                className="num"
                                placeholder="0"
                              />
                              <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-navy-400">
                                {currency}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-start gap-2 rounded-xl bg-navy-50 px-3 py-2.5 text-[11px] leading-relaxed text-navy-500">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
                      {t('onboarding.housingRule')}
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <OptionCard
                        selected={draft.settings.transportStatus === 'motorized'}
                        onClick={() => updateSetting('transportStatus', 'motorized')}
                        title={t('onboarding.motorized')}
                        description={t('onboarding.motorizedHint')}
                        icon={Car}
                        badge="يمتلك سيارة"
                      />
                      <OptionCard
                        selected={draft.settings.transportStatus === 'non_motorized'}
                        onClick={() => updateSetting('transportStatus', 'non_motorized')}
                        title={t('onboarding.nonMotorized')}
                        description={t('onboarding.nonMotorizedHint')}
                        icon={Bike}
                        badge="لا يمتلك سيارة"
                      />
                    </div>

                    {draft.settings.transportStatus === 'motorized' && (
                      <div className="animate-fade-up grid gap-4 rounded-2xl border border-pine-100 bg-pine-50/50 p-4 sm:grid-cols-3">
                        <div>
                          <Label htmlFor="fuel">{t('onboarding.fuel')}</Label>
                          <Input
                            id="fuel"
                            type="number"
                            min="0"
                            value={draft.settings.fuel || ''}
                            onChange={(event) => updateSetting('fuel', safeNumber(event.target.value))}
                            className="num"
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <Label htmlFor="insurance">{t('onboarding.carInsurance')}</Label>
                          <Input
                            id="insurance"
                            type="number"
                            min="0"
                            value={draft.settings.carInsurance || ''}
                            onChange={(event) => updateSetting('carInsurance', safeNumber(event.target.value))}
                            className="num"
                            placeholder="0"
                          />
                          <p className="mt-1 text-[10px] leading-relaxed text-navy-400">{t('onboarding.carInsuranceHint')}</p>
                        </div>
                        <div>
                          <Label htmlFor="maintenance">{t('onboarding.carMaintenance')}</Label>
                          <Input
                            id="maintenance"
                            type="number"
                            min="0"
                            value={draft.settings.carMaintenance || ''}
                            onChange={(event) => updateSetting('carMaintenance', safeNumber(event.target.value))}
                            className="num"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    )}

                    <div className={cn('rounded-2xl border border-navy-100 p-4', draft.settings.transportStatus === 'non_motorized' && 'bg-navy-50/50')}>
                      <Label htmlFor="public-transport">{t('onboarding.publicTransport')}</Label>
                      <div className="relative max-w-xs">
                        <Input
                          id="public-transport"
                          type="number"
                          min="0"
                          value={draft.settings.publicTransport || ''}
                          onChange={(event) => updateSetting('publicTransport', safeNumber(event.target.value))}
                          className="num"
                          placeholder="0"
                        />
                        <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-navy-400">
                          {currency}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-navy-400">
                        {draft.settings.transportStatus === 'non_motorized' ? t('onboarding.nonMotorizedHint') : t('common.optional')}
                      </p>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div className="flex flex-col gap-3 rounded-2xl bg-navy-950 p-4 text-white sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">{t('onboarding.totalRates')}</p>
                        <p className={cn('num mt-1 text-2xl font-extrabold', ratesTotal === 100 ? 'text-pine-300' : 'text-coral')}>
                          {formatNumber(ratesTotal, language)} %
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-3 py-1.5 text-[11px] font-bold',
                            ratesTotal === 100 ? 'bg-pine-500/15 text-pine-300' : 'bg-coral/15 text-coral',
                          )}
                        >
                          {ratesTotal === 100 ? t('onboarding.ratesValid') : t('budget.totalMust100')}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={resetRates}
                          className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t('common.reset')}
                        </Button>
                      </div>
                    </div>
                    {errors.rates && (
                      <p className="rounded-xl bg-coral/10 px-3 py-2 text-xs font-semibold text-coral">
                        {t('onboarding.ratesError', { total: formatNumber(ratesTotal, language) })}
                      </p>
                    )}
                    <div className="space-y-3">
                      {CATEGORY_ORDER.map((category) => {
                        const meta = CATEGORY_META[category]
                        const amount = (salary * draft.percentages[category]) / 100
                        return (
                          <div key={category} className="rounded-2xl border border-navy-100 bg-white p-3.5">
                            <div className="flex items-center gap-3">
                              <CategoryIcon category={category} size="sm" />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-navy-900">{t(meta.labelKey as never)}</p>
                                <p className="num text-[11px] font-medium text-navy-400">
                                  {formatCurrency(amount, currency, language)} {t('common.perMonth')}
                                </p>
                              </div>
                              <div className="relative w-20">
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.5"
                                  value={draft.percentages[category]}
                                  onChange={(event) => updatePercentage(category, safeNumber(event.target.value))}
                                  className="h-9 pe-7 text-center text-xs font-bold num"
                                />
                                <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-navy-400">
                                  %
                                </span>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center gap-3">
                              <Slider
                                value={draft.percentages[category]}
                                onChange={(value) => updatePercentage(category, value)}
                                ariaLabel={t(meta.labelKey as never)}
                                step={0.5}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <div className="flex items-start gap-2 rounded-xl bg-gold/10 px-3 py-2.5 text-[11px] leading-relaxed text-[#8c6114]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      {t('onboarding.ratesWarning')}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div className="rounded-2xl border border-navy-100 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-extrabold text-navy-900">{t('budget.savingsSplit')}</h3>
                          <p className="mt-0.5 text-[11px] text-navy-500">{t('budget.savingsSplitHint')}</p>
                        </div>
                        <span
                          className={cn(
                            'num rounded-full px-2.5 py-1 text-[11px] font-bold',
                            splitTotal === 100 ? 'bg-pine-50 text-pine-700' : 'bg-coral/10 text-coral',
                          )}
                        >
                          {formatNumber(splitTotal, language)} %
                        </span>
                      </div>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl bg-pine-50/60 p-3">
                          <div className="flex items-center gap-2">
                            <PiggyBank className="h-4 w-4 text-pine-600" />
                            <Label className="mb-0 text-xs">{t('budget.emergency')}</Label>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <Slider
                              value={draft.savingsSplit.emergency}
                              onChange={(value) =>
                                setDraft((current) => ({
                                  ...current,
                                  savingsSplit: { ...current.savingsSplit, emergency: value },
                                }))
                              }
                              ariaLabel={t('budget.emergency')}
                            />
                            <div className="relative w-16 shrink-0">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                value={draft.savingsSplit.emergency}
                                onChange={(event) =>
                                  setDraft((current) => ({
                                    ...current,
                                    savingsSplit: {
                                      ...current.savingsSplit,
                                      emergency: Math.max(0, Math.min(100, safeNumber(event.target.value))),
                                    },
                                  }))
                                }
                                className="h-9 pe-6 text-center text-xs num"
                              />
                              <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[10px] text-navy-400">%</span>
                            </div>
                          </div>
                          <p className="num mt-2 text-xs font-bold text-pine-700">
                            {formatCurrency((salary * draft.percentages.savings * draft.savingsSplit.emergency) / 10000, currency, language)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-navy-50 p-3">
                          <div className="flex items-center gap-2">
                            <Landmark className="h-4 w-4 text-navy-600" />
                            <Label className="mb-0 text-xs">{t('budget.longTerm')}</Label>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <Slider
                              value={draft.savingsSplit.longTerm}
                              onChange={(value) =>
                                setDraft((current) => ({
                                  ...current,
                                  savingsSplit: { ...current.savingsSplit, longTerm: value },
                                }))
                              }
                              ariaLabel={t('budget.longTerm')}
                            />
                            <div className="relative w-16 shrink-0">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                value={draft.savingsSplit.longTerm}
                                onChange={(event) =>
                                  setDraft((current) => ({
                                    ...current,
                                    savingsSplit: {
                                      ...current.savingsSplit,
                                      longTerm: Math.max(0, Math.min(100, safeNumber(event.target.value))),
                                    },
                                  }))
                                }
                                className="h-9 pe-6 text-center text-xs num"
                              />
                              <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[10px] text-navy-400">%</span>
                            </div>
                          </div>
                          <p className="num mt-2 text-xs font-bold text-navy-700">
                            {formatCurrency((salary * draft.percentages.savings * draft.savingsSplit.longTerm) / 10000, currency, language)}
                          </p>
                        </div>
                      </div>
                      {errors.savings && <p className="mt-2 text-xs font-semibold text-coral">{errors.savings}</p>}
                    </div>

                    <div className="rounded-2xl border border-navy-100 p-4">
                      <div className="flex items-center gap-2">
                        <HandHeart className="h-4 w-4 text-coral" />
                        <h3 className="text-sm font-extrabold text-navy-900">{t('onboarding.donationTitle')}</h3>
                      </div>
                      <p className="mt-1 text-[11px] text-navy-500">{t('onboarding.donationSubtitle')}</p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <OptionCard
                          selected={draft.donationMode === 'auto'}
                          onClick={() => setDraft((current) => ({ ...current, donationMode: 'auto' }))}
                          title={t('onboarding.donationAuto')}
                          description={t('budget.donationAutoHint', {
                            amount: formatCurrency((salary * draft.percentages.donation) / 100, currency, language),
                          })}
                          icon={Sparkles}
                        />
                        <OptionCard
                          selected={draft.donationMode === 'manual'}
                          onClick={() => setDraft((current) => ({ ...current, donationMode: 'manual' }))}
                          title={t('onboarding.donationManual')}
                          description={t('budget.donationManualHint')}
                          icon={HandHeart}
                        />
                      </div>
                      {draft.donationMode === 'manual' && (
                        <div className="mt-3 max-w-xs">
                          <Label htmlFor="donation-amount">{t('onboarding.donationAmount')}</Label>
                          <Input
                            id="donation-amount"
                            type="number"
                            min="0"
                            value={draft.donationAmount || ''}
                            onChange={(event) =>
                              setDraft((current) => ({ ...current, donationAmount: safeNumber(event.target.value) }))
                            }
                            className="num"
                            placeholder="0"
                          />
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-navy-950 p-4 text-white">
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-pine-300" />
                        <p className="text-xs font-bold text-pine-300">{t('onboarding.ratesValid')}</p>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {CATEGORY_ORDER.map((category) => (
                          <div key={category} className="rounded-xl bg-white/5 p-2.5">
                            <p className="text-[9px] font-semibold text-navy-300">{t(CATEGORY_META[category].labelKey as never)}</p>
                            <p className="num mt-1 text-xs font-extrabold">
                              {formatCurrency((salary * draft.percentages[category]) / 100, currency, language)}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                        <span className="text-[10px] font-medium text-navy-300">{t('budget.totalBudget')}</span>
                        <span className="num text-sm font-extrabold text-pine-300">
                          {formatCurrency((salary * ratesTotal) / 100, currency, language)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-navy-100 bg-navy-50/40 px-5 py-4 sm:px-7">
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (step === 0) onCancel()
                    else setStep((current) => Math.max(0, current - 1))
                  }}
                >
                  <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                  {step === 0 ? t('common.cancel') : t('common.previous')}
                </Button>
                <div className="flex items-center gap-2">
                  {mode === 'edit' && isLastStep && (
                    <span className="hidden text-[11px] text-navy-400 sm:inline">{t('onboarding.ratesWarning')}</span>
                  )}
                  <Button variant="success" onClick={goNext}>
                    {isLastStep ? (mode === 'edit' ? t('onboarding.saveProfile') : t('onboarding.createProfile')) : t('common.next')}
                    {isLastStep ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
                  </Button>
                </div>
              </div>
            </div>

            <p className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-navy-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('landing.noAccount')}
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}

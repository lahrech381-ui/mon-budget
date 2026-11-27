import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  CircleDollarSign,
  HandHeart,
  Info,
  Landmark,
  PiggyBank,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { CategoryIcon } from '../components/CategoryIcon'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { Slider } from '../components/ui/Slider'
import { Dialog } from '../components/ui/Dialog'
import { Badge } from '../components/ui/Badge'
import { CATEGORY_META, CATEGORY_ORDER, DEFAULT_PERCENTAGES } from '../lib/constants'
import {
  categoryBudget,
  donationSuggestedAmount,
  savingsSplitIsValid,
  savingsSplitTotal,
  totalRates,
} from '../lib/calculations'
import { getFixedCharges } from '../lib/profile'
import { formatCurrency, formatNumber, formatPercent, cn, safeNumber } from '../lib/utils'
import type { CategoryId, CategoryPercentages } from '../types'

export function BudgetPage() {
  const {
    activeProfile,
    t,
    language,
    updateProfileConfiguration,
    resetPercentages,
    toast,
  } = useApp()
  const [percentages, setPercentages] = useState<CategoryPercentages>(
    activeProfile?.percentages ?? DEFAULT_PERCENTAGES,
  )
  const [savingsSplit, setSavingsSplit] = useState(
    activeProfile?.savingsSplit ?? { emergency: 50, longTerm: 50 },
  )
  const [donationMode, setDonationMode] = useState(activeProfile?.donationMode ?? 'auto')
  const [donationAmount, setDonationAmount] = useState(activeProfile?.donationAmount ?? 0)
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    if (!activeProfile) return
    setPercentages(activeProfile.percentages)
    setSavingsSplit(activeProfile.savingsSplit)
    setDonationMode(activeProfile.donationMode)
    setDonationAmount(activeProfile.donationAmount)
  }, [activeProfile?.id, activeProfile?.updatedAt])

  const isDirty = useMemo(() => {
    if (!activeProfile) return false
    return (
      JSON.stringify(percentages) !== JSON.stringify(activeProfile.percentages) ||
      JSON.stringify(savingsSplit) !== JSON.stringify(activeProfile.savingsSplit) ||
      donationMode !== activeProfile.donationMode ||
      Number(donationAmount) !== Number(activeProfile.donationAmount)
    )
  }, [activeProfile, percentages, savingsSplit, donationMode, donationAmount])

  if (!activeProfile) return null

  const currency = activeProfile.settings.currency
  const salary = activeProfile.settings.salary
  const total = totalRates(percentages)
  const totalValid = Math.abs(total - 100) < 0.001
  const splitTotal = savingsSplitTotal({ savingsSplit })
  const splitValid = savingsSplitIsValid({ savingsSplit })
  const savingsBudget = (salary * percentages.savings) / 100
  const fixedCharges = getFixedCharges(activeProfile.settings)
  const fixedTotal = fixedCharges.reduce((sum, charge) => sum + charge.amount, 0)

  const autoDonation = (salary * percentages.donation) / 100
  const suggestedDonation = donationMode === 'manual' ? donationAmount : autoDonation
  const canSave = totalValid && splitValid

  function updatePercentage(category: CategoryId, value: number) {
    setPercentages((current) => ({
      ...current,
      [category]: Math.max(0, Math.min(100, value)),
    }))
  }

  function handleSave() {
    if (!totalValid) {
      toast(t('toast.ratesError'), 'error')
      return
    }
    if (!splitValid) {
      toast(t('toast.savingsError'), 'error')
      return
    }
    updateProfileConfiguration(activeProfile!.id, {
      name: activeProfile!.name,
      settings: activeProfile!.settings,
      percentages,
      savingsSplit,
      donationMode,
      donationAmount,
    })
    toast(t('budget.saved'))
  }

  function confirmReset() {
    setPercentages({ ...DEFAULT_PERCENTAGES })
    setResetOpen(false)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={activeProfile.name}
        title={t('budget.title')}
        subtitle={t('budget.subtitle')}
        actions={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-4 w-4" />
              {t('budget.reset')}
            </Button>
            <Button variant="success" onClick={handleSave} disabled={!canSave}>
              <Save className="h-4 w-4" />
              {t('budget.save')}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div
            className={cn(
              'flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between',
              totalValid ? 'border-pine-200 bg-pine-50/60' : 'border-coral/25 bg-[#fdf0ee]',
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-11 w-11 items-center justify-center rounded-xl',
                  totalValid ? 'bg-pine-600 text-white' : 'bg-coral text-white',
                )}
              >
                {totalValid ? <Check className="h-5 w-5" strokeWidth={3} /> : <AlertTriangle className="h-5 w-5" />}
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">
                  {t('budget.totalAllocation')}
                </p>
                <p className={cn('num text-2xl font-extrabold', totalValid ? 'text-pine-700' : 'text-coral')}>
                  {formatNumber(total, language)} %
                </p>
                <p className="text-[11px] text-navy-500">
                  {totalValid ? t('budget.totalOk') : t('budget.totalMust100')}
                </p>
              </div>
            </div>
            <div className="text-start sm:text-end">
              <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">{t('budget.totalBudget')}</p>
              <p className="num mt-1 text-xl font-extrabold text-navy-900">
                {formatCurrency((salary * total) / 100, currency, language)}
              </p>
              <p className="text-[11px] text-navy-500">
                {t('budget.ratesHint', { salary: formatCurrency(salary, currency, language) })}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {CATEGORY_ORDER.map((category) => {
              const meta = CATEGORY_META[category]
              const amount = (salary * percentages[category]) / 100
              return (
                <Card key={category} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <CategoryIcon category={category} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-extrabold text-navy-900">{t(meta.labelKey as never)}</h3>
                            <p className="num mt-0.5 text-xs font-semibold text-pine-700">
                              {formatCurrency(amount, currency, language)}
                              <span className="ms-1 font-medium text-navy-400">{t('common.perMonth')}</span>
                            </p>
                          </div>
                          <div className="relative w-20 shrink-0">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={percentages[category]}
                              onChange={(event) => updatePercentage(category, safeNumber(event.target.value))}
                              className="h-9 pe-7 text-center text-xs font-bold num"
                              aria-label={t('budget.percentInput')}
                            />
                            <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-navy-400">
                              %
                            </span>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                          <Slider
                            value={percentages[category]}
                            onChange={(value) => updatePercentage(category, value)}
                            ariaLabel={t(meta.labelKey as never)}
                            step={0.5}
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] text-navy-400">
                          <span>{formatPercent(percentages[category], language)}</span>
                          <span className="num">{formatCurrency(salary * 12 * percentages[category] / 100, currency, language)} {t('common.perYear')}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {isDirty && (
            <div className="flex items-center gap-2 rounded-xl bg-gold/10 px-3 py-2 text-xs font-semibold text-[#8c6114]">
              <Info className="h-4 w-4" />
              {t('budget.unsaved')}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pine-50 text-pine-700">
                  <PiggyBank className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>{t('budget.savingsSplit')}</CardTitle>
                  <CardDescription>{t('budget.savingsSplitHint')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-navy-500">{t('budget.totalAllocation')}</span>
                <Badge variant={splitValid ? 'success' : 'danger'}>{formatNumber(splitTotal, language)} %</Badge>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Label className="mb-0 flex items-center gap-1.5 text-xs">
                    <PiggyBank className="h-3.5 w-3.5 text-pine-600" />
                    {t('budget.emergency')}
                  </Label>
                  <span className="num text-[11px] font-bold text-navy-700">
                    {formatCurrency((savingsBudget * savingsSplit.emergency) / 100, currency, language)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Slider
                    value={savingsSplit.emergency}
                    onChange={(value) => setSavingsSplit((current) => ({ ...current, emergency: value }))}
                    ariaLabel={t('budget.emergency')}
                  />
                  <div className="relative w-16 shrink-0">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={savingsSplit.emergency}
                      onChange={(event) =>
                        setSavingsSplit((current) => ({
                          ...current,
                          emergency: Math.max(0, Math.min(100, safeNumber(event.target.value))),
                        }))
                      }
                      className="h-9 pe-6 text-center text-xs num"
                    />
                    <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[10px] text-navy-400">%</span>
                  </div>
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Label className="mb-0 flex items-center gap-1.5 text-xs">
                    <Landmark className="h-3.5 w-3.5 text-navy-600" />
                    {t('budget.longTerm')}
                  </Label>
                  <span className="num text-[11px] font-bold text-navy-700">
                    {formatCurrency((savingsBudget * savingsSplit.longTerm) / 100, currency, language)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Slider
                    value={savingsSplit.longTerm}
                    onChange={(value) => setSavingsSplit((current) => ({ ...current, longTerm: value }))}
                    ariaLabel={t('budget.longTerm')}
                  />
                  <div className="relative w-16 shrink-0">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={savingsSplit.longTerm}
                      onChange={(event) =>
                        setSavingsSplit((current) => ({
                          ...current,
                          longTerm: Math.max(0, Math.min(100, safeNumber(event.target.value))),
                        }))
                      }
                      className="h-9 pe-6 text-center text-xs num"
                    />
                    <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-[10px] text-navy-400">%</span>
                  </div>
                </div>
              </div>
              {!splitValid && (
                <p className="rounded-xl bg-coral/10 px-3 py-2 text-[11px] font-semibold text-coral">
                  {t('budget.savingsSplitError', { total: formatNumber(splitTotal, language) })}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral/10 text-coral">
                  <HandHeart className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>{t('budget.donationTitle')}</CardTitle>
                  <CardDescription>{t('budget.donationManualHint')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDonationMode('auto')}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-start transition-colors',
                    donationMode === 'auto' ? 'border-pine-500 bg-pine-50/70' : 'border-navy-200 bg-white',
                  )}
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-navy-900">
                    <Sparkles className="h-3.5 w-3.5 text-pine-600" />
                    {t('common.auto')}
                  </span>
                  <span className="mt-1 block text-[10px] text-navy-500">{formatCurrency(autoDonation, currency, language)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDonationMode('manual')}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-start transition-colors',
                    donationMode === 'manual' ? 'border-pine-500 bg-pine-50/70' : 'border-navy-200 bg-white',
                  )}
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-navy-900">
                    <CircleDollarSign className="h-3.5 w-3.5 text-navy-500" />
                    {t('common.manual')}
                  </span>
                  <span className="mt-1 block text-[10px] text-navy-500">{formatCurrency(donationAmount, currency, language)}</span>
                </button>
              </div>
              {donationMode === 'manual' && (
                <div>
                  <Label htmlFor="donation-setting">{t('budget.donationAmount')}</Label>
                  <Input
                    id="donation-setting"
                    type="number"
                    min="0"
                    value={donationAmount || ''}
                    onChange={(event) => setDonationAmount(safeNumber(event.target.value))}
                    className="num"
                    placeholder="0"
                  />
                </div>
              )}
              <p className="rounded-xl bg-navy-50 px-3 py-2 text-[10px] leading-relaxed text-navy-500">
                {donationMode === 'auto'
                  ? t('budget.donationAutoHint', { amount: formatCurrency(autoDonation, currency, language) })
                  : t('budget.donationManualHint')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-600">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>{t('budget.fixedCharges')}</CardTitle>
                  <CardDescription>{t('budget.fixedChargesHint')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {fixedCharges.length === 0 ? (
                <p className="text-xs text-navy-400">{t('common.none')}</p>
              ) : (
                <div className="space-y-2">
                  {fixedCharges.map((charge) => (
                    <div key={`${charge.subcategory}-${charge.amount}`} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-navy-500">{t(charge.labelKey as never)}</span>
                      <span className="num font-bold text-navy-800">{formatCurrency(charge.amount, currency, language)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-navy-100 pt-2 text-xs">
                    <span className="font-bold text-navy-700">{t('dashboard.fixedTotal')}</span>
                    <span className="num font-extrabold text-navy-900">{formatCurrency(fixedTotal, currency, language)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="rounded-2xl bg-navy-950 p-4 text-white">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-pine-300" />
              <p className="text-xs font-bold text-pine-300">{t('budget.salaryBasis')}</p>
            </div>
            <p className="num mt-2 text-lg font-extrabold">{formatCurrency(salary, currency, language)}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-navy-300">{t('onboarding.ratesWarning')}</p>
          </div>
        </div>
      </div>

      <Dialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={t('budget.resetTitle')}
        description={t('budget.resetMessage')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={confirmReset}>
              <RotateCcw className="h-4 w-4" />
              {t('common.reset')}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-5 gap-2">
          {CATEGORY_ORDER.map((category) => (
            <div key={category} className="rounded-xl bg-navy-50 p-2 text-center">
              <CategoryIcon category={category} size="sm" className="mx-auto" />
              <p className="mt-1.5 text-[9px] font-semibold text-navy-500">{t(CATEGORY_META[category].labelKey as never)}</p>
              <p className="num mt-0.5 text-xs font-extrabold text-navy-900">{DEFAULT_PERCENTAGES[category]}%</p>
            </div>
          ))}
        </div>
      </Dialog>
    </div>
  )
}

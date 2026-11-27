import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Check,
  FlaskConical,
  Info,
  Landmark,
  PiggyBank,
  RotateCcw,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { CategoryIcon } from '../components/CategoryIcon'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { Slider } from '../components/ui/Slider'
import { Badge } from '../components/ui/Badge'
import { Dialog } from '../components/ui/Dialog'
import { CATEGORY_META, CATEGORY_ORDER } from '../lib/constants'
import {
  computeBudgetSummary,
  simulateBudgetSummary,
  totalRates,
} from '../lib/calculations'
import {
  cn,
  formatMonth,
  formatNumber,
  formatPercent,
  safeNumber,
} from '../lib/utils'
import type { CategoryId, CategoryPercentages } from '../types'

export function SimulatorPage() {
  const {
    activeProfile,
    state,
    t,
    language,
    formatMoney,
    updateProfileConfiguration,
    toast,
  } = useApp()
  const [simSalary, setSimSalary] = useState(activeProfile?.settings.salary ?? 0)
  const [simPercentages, setSimPercentages] = useState<CategoryPercentages>(
    activeProfile?.percentages ?? { housing: 50, transport: 15, leisure: 10, savings: 20, donation: 5 },
  )
  const [applyType, setApplyType] = useState<'salary' | 'rates' | null>(null)

  useEffect(() => {
    if (!activeProfile) return
    setSimSalary(activeProfile.settings.salary)
    setSimPercentages(activeProfile.percentages)
  }, [activeProfile?.id, activeProfile?.updatedAt])

  const month = state.selectedMonth
  const currentSummary = useMemo(
    () => (activeProfile ? computeBudgetSummary(activeProfile, month) : null),
    [activeProfile, month],
  )
  const simSummary = useMemo(
    () =>
      activeProfile && currentSummary
        ? simulateBudgetSummary(activeProfile, month, simSalary, simPercentages)
        : null,
    [activeProfile, currentSummary, month, simSalary, simPercentages],
  )

  if (!activeProfile || !currentSummary || !simSummary) return null

  const ratesTotal = totalRates(simPercentages)
  const ratesValid = Math.abs(ratesTotal - 100) < 0.001
  const currency = activeProfile.settings.currency
  const currentSavingsBudget =
    currentSummary.categories.find((item) => item.id === 'savings')?.budget ?? 0
  const simSavingsBudget = simSummary.categories.find((item) => item.id === 'savings')?.budget ?? 0
  const salaryDelta = simSalary - currentSummary.salary
  const salaryDeltaPercent =
    currentSummary.salary > 0 ? (salaryDelta / currentSummary.salary) * 100 : 0

  const chartData = CATEGORY_ORDER.map((category) => ({
    name: t(CATEGORY_META[category].labelKey as never),
    current: currentSummary.categories.find((item) => item.id === category)?.budget ?? 0,
    simulated: simSummary.categories.find((item) => item.id === category)?.budget ?? 0,
  }))

  function updatePercentage(category: CategoryId, value: number) {
    setSimPercentages((current) => ({
      ...current,
      [category]: Math.max(0, Math.min(100, value)),
    }))
  }

  function adjustSalary(percent: number) {
    setSimSalary((current) => Math.max(0, Math.round(current * (1 + percent / 100))))
  }

  function resetSimulation() {
    if (!activeProfile) return
    setSimSalary(activeProfile.settings.salary)
    setSimPercentages(activeProfile.percentages)
  }

  function applyChanges() {
    if (!activeProfile || !applyType) return
    if (applyType === 'rates' && !ratesValid) {
      toast(t('toast.ratesError'), 'error')
      return
    }
    updateProfileConfiguration(activeProfile.id, {
      name: activeProfile.name,
      settings:
        applyType === 'salary'
          ? { ...activeProfile.settings, salary: Math.max(0, simSalary) }
          : activeProfile.settings,
      percentages: applyType === 'rates' ? simPercentages : activeProfile.percentages,
      savingsSplit: activeProfile.savingsSplit,
      donationMode: activeProfile.donationMode,
      donationAmount: activeProfile.donationAmount,
    })
    setApplyType(null)
    toast(t('toast.simulationApplied'))
  }

  const salaryTone = salaryDelta > 0 ? 'text-pine-700' : salaryDelta < 0 ? 'text-coral' : 'text-navy-900'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatMonth(month, language)}
        title={t('simulator.title')}
        subtitle={t('simulator.subtitle')}
        actions={
          <Button variant="secondary" onClick={resetSimulation}>
            <RotateCcw className="h-4 w-4" />
            {t('simulator.reset')}
          </Button>
        }
      />

      <div className="flex items-start gap-2 rounded-xl bg-navy-50 px-3 py-2.5 text-[11px] leading-relaxed text-navy-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        {t('simulator.previewOnly')}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('simulator.current')}</p>
          <p className="num mt-1 text-lg font-extrabold text-navy-900">{formatMoney(currentSummary.salary)}</p>
          <p className="mt-1 text-[10px] text-navy-400">{t('dashboard.salary')}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('simulator.simulated')}</p>
          <p className={cn('num mt-1 text-lg font-extrabold', salaryTone)}>{formatMoney(simSalary)}</p>
          <p className={cn('mt-1 text-[10px] font-semibold', salaryTone)}>
            {salaryDelta >= 0 ? '+' : ''}{formatMoney(salaryDelta)} · {salaryDeltaPercent >= 0 ? '+' : ''}{formatNumber(salaryDeltaPercent, language, 1)}%
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('simulator.savings')}</p>
          <p className="num mt-1 text-lg font-extrabold text-pine-700">{formatMoney(simSavingsBudget)}</p>
          <p className="mt-1 text-[10px] text-navy-400">{t('simulator.current')} · {formatMoney(currentSavingsBudget)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('simulator.monthlyBudget')}</p>
          <p className="num mt-1 text-lg font-extrabold text-navy-900">{formatMoney(simSummary.totalBudget)}</p>
          <p className="mt-1 text-[10px] text-navy-400">{t('budget.totalBudget')}</p>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.25fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                  <WalletCards className="h-4 w-4" />
                </span>
                <div>
                  <CardTitle>{t('simulator.salaryVariation')}</CardTitle>
                  <CardDescription>{t('simulator.salaryHint')}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="sim-salary">{t('simulator.newSalary')}</Label>
                <div className="relative">
                  <Input
                    id="sim-salary"
                    type="number"
                    min="0"
                    value={simSalary || ''}
                    onChange={(event) => setSimSalary(safeNumber(event.target.value))}
                    className="num ps-10"
                    placeholder="0"
                  />
                  <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-navy-400">
                    {currency}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[-10, -5, 5, 10].map((value) => (
                  <Button
                    key={value}
                    variant="secondary"
                    size="sm"
                    onClick={() => adjustSalary(value)}
                    className={cn(value > 0 ? 'text-pine-700' : 'text-coral')}
                  >
                    {value > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                    {value > 0 ? '+' : ''}{value}%
                  </Button>
                ))}
              </div>
              <div className="rounded-xl bg-navy-50 px-3 py-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-navy-500">{t('simulator.difference')}</span>
                  <span className={cn('num font-extrabold', salaryTone)}>
                    {salaryDelta >= 0 ? '+' : ''}{formatMoney(salaryDelta)}
                  </span>
                </div>
              </div>
              <Button variant="success" className="w-full" onClick={() => setApplyType('salary')}>
                <Check className="h-4 w-4" />
                {t('simulator.applySalary')}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between">
              <div>
                <CardTitle>{t('simulator.rates')}</CardTitle>
                <CardDescription>{t('simulator.ratesHint')}</CardDescription>
              </div>
              <Badge variant={ratesValid ? 'success' : 'danger'}>{formatNumber(ratesTotal, language)} %</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {CATEGORY_ORDER.map((category) => (
                <div key={category} className="rounded-xl border border-navy-100 p-3">
                  <div className="flex items-center gap-2">
                    <CategoryIcon category={category} size="sm" />
                    <span className="flex-1 text-xs font-bold text-navy-900">{t(CATEGORY_META[category].labelKey as never)}</span>
                    <span className="num text-[11px] font-semibold text-pine-700">
                      {formatMoney((simSalary * simPercentages[category]) / 100)}
                    </span>
                    <div className="relative w-16 shrink-0">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={simPercentages[category]}
                        onChange={(event) => updatePercentage(category, safeNumber(event.target.value))}
                        className="h-8 pe-5 text-center text-[11px] font-bold num"
                      />
                      <span className="pointer-events-none absolute end-1.5 top-1/2 -translate-y-1/2 text-[9px] text-navy-400">%</span>
                    </div>
                  </div>
                  <div className="mt-2">
                    <Slider
                      value={simPercentages[category]}
                      onChange={(value) => updatePercentage(category, value)}
                      ariaLabel={t(CATEGORY_META[category].labelKey as never)}
                      step={0.5}
                    />
                  </div>
                </div>
              ))}
              {!ratesValid && (
                <p className="rounded-xl bg-coral/10 px-3 py-2 text-[11px] font-semibold text-coral">
                  {t('simulator.ratesError')}
                </p>
              )}
              <Button
                variant="success"
                className="w-full"
                onClick={() => setApplyType('rates')}
                disabled={!ratesValid}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {t('simulator.applyRates')}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>{t('simulator.impact')}</CardTitle>
              <CardDescription>{t('simulator.previewOnly')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barGap={4}>
                    <CartesianGrid stroke="#eef2f5" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#6794b1' }} tickLine={false} axisLine={false} />
                    <YAxis
                      tick={{ fontSize: 9, fill: '#6794b1' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => formatMoney(Number(value), true)}
                      width={54}
                    />
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value))}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e4ecf2', fontSize: 11 }}
                    />
                    <Bar dataKey="current" name={t('simulator.current')} fill="#c4d6e2" radius={[5, 5, 0, 0]} barSize={16} />
                    <Bar dataKey="simulated" name={t('simulator.simulated')} fill="#059670" radius={[5, 5, 0, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center justify-center gap-4 text-[10px] font-semibold text-navy-500">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-navy-200" />{t('simulator.current')}</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-pine-500" />{t('simulator.simulated')}</span>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-navy-950 p-4 text-white">
              <div className="flex items-center gap-2 text-pine-300">
                <PiggyBank className="h-4 w-4" />
                <p className="text-[10px] font-bold uppercase tracking-wide">{t('simulator.annualSavingsCurrent')}</p>
              </div>
              <p className="num mt-2 text-xl font-extrabold">{formatMoney(currentSavingsBudget * 12)}</p>
              <p className="mt-1 text-[10px] text-navy-300">{t('common.perYear')}</p>
            </div>
            <div className="rounded-2xl bg-pine-600 p-4 text-white">
              <div className="flex items-center gap-2 text-pine-100">
                <PiggyBank className="h-4 w-4" />
                <p className="text-[10px] font-bold uppercase tracking-wide">{t('simulator.annualSavingsSimulated')}</p>
              </div>
              <p className="num mt-2 text-xl font-extrabold">{formatMoney(simSavingsBudget * 12)}</p>
              <p className="mt-1 text-[10px] text-pine-100">
                {simSavingsBudget * 12 - currentSavingsBudget * 12 >= 0 ? '+' : ''}
                {formatMoney(simSavingsBudget * 12 - currentSavingsBudget * 12)}
              </p>
            </div>
          </div>

          <Card>
            <CardContent className="p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-navy-50 p-3">
                  <div className="flex items-center gap-1.5 text-navy-500">
                    <Landmark className="h-3.5 w-3.5" />
                    <p className="text-[9px] font-bold uppercase tracking-wide">{t('simulator.remaining')}</p>
                  </div>
                  <p className={cn('num mt-1 text-sm font-extrabold', simSummary.remaining < 0 ? 'text-coral' : 'text-navy-900')}>
                    {formatMoney(simSummary.remaining)}
                  </p>
                </div>
                <div className="rounded-xl bg-navy-50 p-3">
                  <div className="flex items-center gap-1.5 text-navy-500">
                    <FlaskConical className="h-3.5 w-3.5" />
                    <p className="text-[9px] font-bold uppercase tracking-wide">{t('dashboard.consumption')}</p>
                  </div>
                  <p className="num mt-1 text-sm font-extrabold text-navy-900">
                    {formatPercent(simSummary.consumptionRate, language)}
                  </p>
                </div>
                <div className="rounded-xl bg-navy-50 p-3">
                  <div className="flex items-center gap-1.5 text-navy-500">
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    <p className="text-[9px] font-bold uppercase tracking-wide">{t('simulator.difference')}</p>
                  </div>
                  <p className="num mt-1 text-sm font-extrabold text-navy-900">
                    {formatMoney(simSummary.remaining - currentSummary.remaining)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog
        open={Boolean(applyType)}
        onOpenChange={(open) => {
          if (!open) setApplyType(null)
        }}
        title={t('simulator.applyConfirm')}
        description={applyType === 'salary' ? t('simulator.applySalaryOnly') : t('simulator.applyRatesOnly')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setApplyType(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="success" onClick={applyChanges}>
              <Check className="h-4 w-4" />
              {t('common.apply')}
            </Button>
          </>
        }
      >
        <div className="space-y-2 rounded-2xl bg-navy-50 p-4 text-sm">
          {applyType === 'salary' ? (
            <div className="flex items-center justify-between">
              <span className="text-navy-500">{t('simulator.newSalary')}</span>
              <span className="num font-extrabold text-navy-900">{formatMoney(simSalary)}</span>
            </div>
          ) : (
            CATEGORY_ORDER.map((category) => (
              <div key={category} className="flex items-center justify-between text-xs">
                <span className="text-navy-500">{t(CATEGORY_META[category].labelKey as never)}</span>
                <span className="num font-bold text-navy-900">{formatPercent(simPercentages[category], language)}</span>
              </div>
            ))
          )}
        </div>
      </Dialog>
    </div>
  )
}

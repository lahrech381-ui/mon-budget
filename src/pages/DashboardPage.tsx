import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  FileBarChart,
  Gauge,
  Info,
  Landmark,
  PiggyBank,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../components/StatCard'
import { CategoryIcon } from '../components/CategoryIcon'
import { EmptyState } from '../components/EmptyState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Progress } from '../components/ui/Progress'
import { Dialog } from '../components/ui/Dialog'
import {
  computeBudgetSummary,
  expensesForMonth,
  getAnnualSavingsProjection,
  getBudgetInsights,
  type BudgetInsight,
} from '../lib/calculations'
import { CATEGORY_COLORS, CATEGORY_META, CATEGORY_ORDER } from '../lib/constants'
import { getFixedCharges } from '../lib/profile'
import {
  formatCurrency,
  formatDate,
  formatMonth,
  formatPercent,
  cn,
} from '../lib/utils'
import type { CategoryId } from '../types'

const STATUS_VARIANTS = {
  ok: 'success',
  warning: 'warning',
  exceeded: 'danger',
} as const

const STATUS_KEYS = {
  ok: 'status.ok',
  warning: 'status.warning',
  exceeded: 'status.exceeded',
} as const

function ChartTooltip({
  active,
  payload,
  label,
  formatMoney,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number; color?: string; payload?: Record<string, unknown> }>
  label?: string
  formatMoney: (amount: number) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-navy-100 bg-white px-3 py-2.5 shadow-float">
      {label && <p className="mb-1.5 text-[11px] font-bold text-navy-500">{label}</p>}
      <div className="space-y-1">
        {payload.map((item, index) => (
          <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-navy-500">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
            <span className="num font-extrabold text-navy-900">{formatMoney(Number(item.value) || 0)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function InsightRow({ insight }: { insight: BudgetInsight }) {
  const { t, formatMoney, language, setPage } = useApp()
  const categoryLabel = (category: CategoryId) => t(CATEGORY_META[category].labelKey as never)

  const tones = {
    danger: { icon: AlertTriangle, className: 'bg-coral/15 text-coral' },
    warning: { icon: AlertTriangle, className: 'bg-gold/15 text-[#d6a344]' },
    success: { icon: CheckCircle2, className: 'bg-pine-400/15 text-pine-300' },
    info: { icon: Info, className: 'bg-white/10 text-navy-300' },
  }
  const tone = tones[insight.tone]
  const Icon = tone.icon

  let title = ''
  let hint = ''
  switch (insight.code) {
    case 'overspent':
      title = t('assistant.overspentTitle', {
        category: categoryLabel(insight.category),
        amount: formatMoney(insight.amount),
      })
      hint = t('assistant.overspentHint')
      break
    case 'warning':
      title = t('assistant.warningTitle', {
        category: categoryLabel(insight.category),
        percent: formatPercent(insight.percent, language),
      })
      hint = t('assistant.warningHint', { amount: formatMoney(insight.amount) })
      break
    case 'savingsLow':
      title = t('assistant.savingsLowTitle')
      hint = t('assistant.savingsLowHint', {
        amount: formatMoney(insight.amount),
        percent: insight.percent,
      })
      break
    case 'savingsGood':
      title = t('assistant.savingsGoodTitle')
      hint = t('assistant.savingsGoodHint', { amount: formatMoney(insight.amount) })
      break
    case 'donation':
      title = t('assistant.donationTitle')
      hint = t('assistant.donationHint', { amount: formatMoney(insight.amount) })
      break
    case 'annualProjection':
      title = t('assistant.annualProjection', { amount: formatMoney(insight.amount) })
      hint = t('assistant.savingsRate', { percent: formatPercent(0, language) })
      break
    case 'allGood':
      title = t('assistant.allGood')
      hint = t('assistant.allGoodHint')
      break
    case 'noData':
      title = t('assistant.noData')
      hint = t('assistant.subtitle')
      break
  }

  return (
    <div className="flex gap-2.5 rounded-xl bg-white/[0.045] p-3">
      <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', tone.className)}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold leading-snug text-white">{title}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-navy-300">{hint}</p>
        {insight.code === 'overspent' && (
          <button
            type="button"
            onClick={() => setPage('expenses')}
            className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-pine-300 hover:text-pine-200"
          >
            {t('assistant.tip')}
            <ChevronRight className="h-3 w-3 rtl:rotate-180" />
          </button>
        )}
      </div>
    </div>
  )
}

export function DashboardPage() {
  const {
    activeProfile,
    state,
    t,
    language,
    formatMoney,
    openExpenseDialog,
    closeMonth,
    addFixedCharges,
    toast,
    setPage,
  } = useApp()
  const [closeOpen, setCloseOpen] = useState(false)

  const month = state.selectedMonth
  const summary = useMemo(
    () => (activeProfile ? computeBudgetSummary(activeProfile, month) : null),
    [activeProfile, month],
  )
  const expenses = useMemo(
    () =>
      activeProfile
        ? expensesForMonth(activeProfile, month).sort(
            (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
          )
        : [],
    [activeProfile, month],
  )
  const fixedCharges = useMemo(
    () => (activeProfile ? getFixedCharges(activeProfile.settings) : []),
    [activeProfile],
  )
  const insights = useMemo(
    () => (activeProfile && summary ? getBudgetInsights(activeProfile, summary) : []),
    [activeProfile, summary],
  )
  const annualSavings = useMemo(
    () => (activeProfile ? getAnnualSavingsProjection(activeProfile, month) : 0),
    [activeProfile, month],
  )

  if (!activeProfile || !summary) return null

  const fixedTotal = fixedCharges.reduce((sum, item) => sum + item.amount, 0)
  const overspendTotal = summary.overspent.reduce((sum, item) => sum + Math.abs(item.remaining), 0)
  const consumptionStatus =
    summary.consumptionRate > 100 ? 'exceeded' : summary.consumptionRate >= 80 ? 'warning' : 'ok'

  const pieData = summary.categories.map((item) => ({
    name: t(CATEGORY_META[item.id].labelKey as never),
    value: item.budget,
    color: CATEGORY_COLORS[item.id],
    id: item.id,
  }))

  const barData = summary.categories.map((item) => ({
    name: t(CATEGORY_META[item.id].labelKey as never),
    budget: item.budget,
    actual: item.actual,
  }))

  function handleFixedCharges() {
    const count = addFixedCharges(month)
    toast(
      count > 0 ? t('toast.fixedAdded') : t('toast.fixedAlready'),
      count > 0 ? 'success' : 'info',
    )
  }

  function handleCloseMonth() {
    const closed = closeMonth(month)
    if (closed) toast(t('toast.monthClosed'))
    setCloseOpen(false)
  }

  const alert = summary.overspent.length > 0
    ? {
        tone: 'danger',
        title: t('dashboard.alertOverspent', { count: summary.overspent.length }),
        text: t('dashboard.overspendTotal', { amount: formatMoney(overspendTotal) }),
        icon: AlertTriangle,
      }
    : summary.warnings.length > 0
      ? {
          tone: 'warning',
          title: t('dashboard.alertWarning', { count: summary.warnings.length }),
          text: summary.warnings.map((item) => t(CATEGORY_META[item.id].labelKey as never)).join(' · '),
          icon: AlertTriangle,
        }
      : expenses.length > 0
        ? {
            tone: 'success',
            title: t('dashboard.alertOk'),
            text: t('assistant.savingsGoodHint', { amount: formatMoney(summary.savings) }),
            icon: CheckCircle2,
          }
        : null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${t('dashboard.profile')} · ${activeProfile.name}`}
        title={t('dashboard.greeting')}
        subtitle={t('dashboard.subtitle', { month: formatMonth(month, language) })}
        actions={
          <>
            <Button variant="secondary" onClick={() => setCloseOpen(true)}>
              <CalendarCheck className="h-4 w-4" />
              {t('dashboard.closeMonth')}
            </Button>
            <Button variant="success" onClick={() => openExpenseDialog()}>
              <Plus className="h-4 w-4" strokeWidth={3} />
              {t('dashboard.addExpense')}
            </Button>
          </>
        }
      />

      {alert && (
        <div
          className={cn(
            'flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
            alert.tone === 'danger' && 'border-coral/20 bg-[#fdf0ee]',
            alert.tone === 'warning' && 'border-gold/30 bg-[#fdf6e7]',
            alert.tone === 'success' && 'border-pine-200 bg-pine-50/70',
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                alert.tone === 'danger' && 'bg-coral/15 text-coral',
                alert.tone === 'warning' && 'bg-gold/20 text-[#a9791d]',
                alert.tone === 'success' && 'bg-pine-500/15 text-pine-700',
              )}
            >
              <alert.icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-navy-900">{alert.title}</p>
              <p className="mt-0.5 text-xs text-navy-500">{alert.text}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setPage(summary.overspent.length > 0 ? 'expenses' : 'budget')}
            className="shrink-0"
          >
            {summary.overspent.length > 0 ? t('dashboard.viewExpenses') : t('dashboard.adjustRates')}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </Button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={t('dashboard.salary')}
          value={formatMoney(summary.salary)}
          hint={t('common.perMonth')}
          icon={WalletCards}
          tone="navy"
        />
        <StatCard
          label={t('dashboard.totalIncome')}
          value={formatMoney(summary.totalIncome)}
          hint={summary.otherIncome > 0 ? `+ ${formatMoney(summary.otherIncome)} ${t('common.otherIncome').toLowerCase()}` : t('dashboard.ofSalary')}
          icon={TrendingUp}
          tone="blue"
        />
        <StatCard
          label={t('dashboard.totalExpenses')}
          value={formatMoney(summary.spending)}
          hint={`${t('dashboard.excludingSavings')} · ${formatPercent(summary.consumptionRate, language)} ${t('dashboard.ofIncome')}`}
          icon={ReceiptText}
          tone={consumptionStatus === 'exceeded' ? 'coral' : 'gold'}
        />
        <StatCard
          label={t('dashboard.totalSavings')}
          value={formatMoney(summary.savings)}
          hint={t('dashboard.savingsTargetShort', {
            amount: formatMoney(summary.categories.find((item) => item.id === 'savings')?.budget ?? 0),
          })}
          icon={PiggyBank}
          tone="green"
        />
        <StatCard
          label={t('dashboard.remaining')}
          value={formatMoney(summary.remaining)}
          hint={t('dashboard.remainingHint')}
          icon={Landmark}
          tone={summary.remaining < 0 ? 'coral' : 'blue'}
        />
        <StatCard
          label={t('dashboard.consumption')}
          value={formatPercent(summary.consumptionRate, language)}
          hint={t('dashboard.ofIncome')}
          icon={Gauge}
          tone={consumptionStatus === 'exceeded' ? 'coral' : consumptionStatus === 'warning' ? 'gold' : 'green'}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_1.35fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t('dashboard.budgetSplit')}</CardTitle>
            <CardDescription>{t('dashboard.budgetSplitHint')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative mx-auto h-[220px] w-full max-w-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip formatMoney={formatMoney} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[9px] font-bold uppercase tracking-wide text-navy-400">
                  {t('dashboard.pieCenter')}
                </span>
                <span className="num mt-1 text-lg font-extrabold text-navy-900">
                  {formatMoney(summary.totalBudget, true)}
                </span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {summary.categories.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[item.id] }} />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-navy-500">
                    {t(CATEGORY_META[item.id].labelKey as never)}
                  </span>
                  <span className="num text-[11px] font-bold text-navy-800">{formatPercent(item.percentage, language)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>{t('dashboard.budgetVsActual')}</CardTitle>
              <CardDescription>{formatMonth(month, language)}</CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-semibold text-navy-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-navy-200" />
                {t('chart.budget')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-pine-500" />
                {t('chart.actual')}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[286px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical" margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barGap={2}>
                  <CartesianGrid stroke="#eef2f5" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 10, fill: '#6794b1' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => formatMoney(Number(value), true)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={82}
                    tick={{ fontSize: 10, fill: '#477897', fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<ChartTooltip formatMoney={formatMoney} />} cursor={{ fill: '#f2f6f9' }} />
                  <Bar dataKey="budget" name={t('chart.budget')} fill="#c4d6e2" radius={[0, 5, 5, 0]} barSize={9} />
                  <Bar dataKey="actual" name={t('chart.actual')} fill="#059670" radius={[0, 5, 5, 0]} barSize={9} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-navy-50 px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-wide text-navy-400">{t('chart.budget')}</p>
                <p className="num mt-0.5 text-xs font-extrabold text-navy-900">{formatMoney(summary.totalBudget, true)}</p>
              </div>
              <div className="rounded-xl bg-pine-50 px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-wide text-pine-600">{t('chart.actual')}</p>
                <p className="num mt-0.5 text-xs font-extrabold text-pine-800">{formatMoney(summary.totalActual, true)}</p>
              </div>
              <div className="rounded-xl bg-navy-50 px-3 py-2">
                <p className="text-[9px] font-bold uppercase tracking-wide text-navy-400">{t('dashboard.remaining')}</p>
                <p className={cn('num mt-0.5 text-xs font-extrabold', summary.remaining < 0 ? 'text-coral' : 'text-navy-900')}>
                  {formatMoney(summary.remaining, true)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="overflow-hidden rounded-2xl bg-navy-950 p-5 text-white shadow-card">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pine-500/15 text-pine-300">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-extrabold">{t('assistant.title')}</p>
                <p className="text-[10px] text-navy-300">{t('assistant.autoDetect')}</p>
              </div>
            </div>
            {summary.overspent.length > 0 ? (
              <Badge variant="danger" className="border-coral/20 bg-coral/15 text-coral">
                {t('assistant.overspendCount', { count: summary.overspent.length })}
              </Badge>
            ) : (
              <Badge className="border-pine-400/20 bg-pine-400/10 text-pine-300">
                {t('assistant.stable')}
              </Badge>
            )}
          </div>
          <div className="mt-4 space-y-2">
            {insights.slice(0, 4).map((insight, index) => (
              <InsightRow key={`${insight.code}-${index}`} insight={insight} />
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-navy-300">{t('dashboard.annualSavings')}</span>
              <span className="num text-sm font-extrabold text-pine-300">{formatMoney(annualSavings)}</span>
            </div>
            <Progress value={summary.savingsRate} className="mt-2 h-1.5 bg-white/10" status="ok" />
            <p className="mt-1.5 text-[9px] text-navy-400">{t('dashboard.savingsProjectionHint')}</p>
          </div>
          <div className="mt-3 flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="flex-1 border-white/15 bg-white/5 text-white hover:bg-white/10"
              onClick={() => setPage('reports')}
            >
              <FileBarChart className="h-3.5 w-3.5" />
              {t('dashboard.viewReports')}
            </Button>
            <Button
              variant="success"
              size="sm"
              className="bg-pine-500 text-navy-950 hover:bg-pine-400"
              onClick={() => setPage('budget')}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t('common.edit')}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>{t('dashboard.categoryProgress')}</CardTitle>
              <CardDescription>{t('dashboard.budgetUsed', { percent: formatPercent(summary.consumptionRate, language) })}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setPage('budget')}>
              {t('dashboard.adjustRates')}
              <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary.categories.map((item) => (
              <div key={item.id}>
                <div className="flex items-center gap-3">
                  <CategoryIcon category={item.id} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-navy-900">
                        {t(CATEGORY_META[item.id].labelKey as never)}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="num text-[10px] font-semibold text-navy-400">
                          {formatMoney(item.actual, true)} / {formatMoney(item.budget, true)}
                        </span>
                        <Badge variant={STATUS_VARIANTS[item.status]} className="hidden sm:inline-flex">
                          {t(STATUS_KEYS[item.status] as never)}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Progress
                        value={item.ratio}
                        status={item.status}
                        className="h-2"
                      />
                      <span className="num w-10 shrink-0 text-end text-[10px] font-bold text-navy-500">
                        {formatPercent(item.ratio, language)}
                      </span>
                    </div>
                    <p className={cn('mt-1 text-[10px] font-medium', item.remaining < 0 ? 'text-coral' : 'text-navy-400')}>
                      {item.remaining < 0
                        ? t('dashboard.over', { amount: formatMoney(Math.abs(item.remaining)) })
                        : t('dashboard.left', { amount: formatMoney(item.remaining) })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader className="flex-row items-start justify-between">
              <div>
                <CardTitle>{t('dashboard.recentExpenses')}</CardTitle>
                <CardDescription>{t('expenses.count', { count: expenses.length })}</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setPage('expenses')}>
                {t('common.viewAll')}
                <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Button>
            </CardHeader>
            <CardContent>
              {expenses.length === 0 ? (
                <EmptyState
                  icon={ReceiptText}
                  title={t('dashboard.noExpenses')}
                  description={t('dashboard.noExpensesHint')}
                  action={
                    <Button variant="success" size="sm" onClick={() => openExpenseDialog()}>
                      <Plus className="h-3.5 w-3.5" />
                      {t('dashboard.addExpense')}
                    </Button>
                  }
                  className="py-7"
                />
              ) : (
                <div className="space-y-1">
                  {expenses.slice(0, 6).map((expense) => (
                    <div key={expense.id} className="flex items-center gap-3 rounded-xl px-1 py-2">
                      <CategoryIcon category={expense.category} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-navy-900">{expense.description}</p>
                        <p className="text-[10px] text-navy-400">
                          {t(CATEGORY_META[expense.category].labelKey as never)} · {formatDate(expense.date, language)}
                        </p>
                      </div>
                      <span className="num shrink-0 text-xs font-extrabold text-navy-900">
                        {formatMoney(expense.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {fixedCharges.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle>{t('dashboard.fixedCharges')}</CardTitle>
                    <CardDescription>{t('dashboard.fixedChargesHint')}</CardDescription>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-600">
                    <CircleDollarSign className="h-4 w-4" />
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {fixedCharges.map((charge) => (
                    <div key={`${charge.subcategory}-${charge.amount}`} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-navy-500">{t(charge.labelKey as never)}</span>
                      <span className="num font-bold text-navy-800">{formatMoney(charge.amount)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-navy-100 pt-2 text-xs">
                    <span className="font-bold text-navy-700">{t('dashboard.fixedTotal')}</span>
                    <span className="num font-extrabold text-navy-900">{formatMoney(fixedTotal)}</span>
                  </div>
                </div>
                <Button variant="secondary" size="sm" className="mt-4 w-full" onClick={handleFixedCharges}>
                  <Plus className="h-3.5 w-3.5" />
                  {t('dashboard.addFixedCharges')}
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="overflow-hidden rounded-2xl bg-pine-600 p-5 text-white shadow-card">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <PiggyBank className="h-5 w-5" />
              </span>
              <Badge className="border-white/15 bg-white/10 text-white">{t('common.annual')}</Badge>
            </div>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-wider text-pine-100">{t('dashboard.annualSavings')}</p>
            <p className="num mt-1 text-2xl font-extrabold">{formatMoney(annualSavings)}</p>
            <p className="mt-1 text-[10px] text-pine-100">{t('dashboard.savingsProjectionHint')}</p>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-[10px] font-medium text-pine-50">
              <TrendingUp className="h-3.5 w-3.5" />
              {t('assistant.annualProjection', { amount: formatMoney(annualSavings) })}
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={closeOpen}
        onOpenChange={setCloseOpen}
        title={t('dashboard.closeMonthTitle')}
        description={t('dashboard.closeMonthMessage')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCloseOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="success" onClick={handleCloseMonth}>
              <CalendarCheck className="h-4 w-4" />
              {t('dashboard.closeMonth')}
            </Button>
          </>
        }
      >
        <div className="rounded-2xl bg-navy-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-navy-500">{t('common.month')}</span>
            <span className="font-extrabold text-navy-900">{formatMonth(month, language)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="font-medium text-navy-500">{t('dashboard.totalExpenses')}</span>
            <span className="num font-extrabold text-navy-900">{formatMoney(summary.spending)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="font-medium text-navy-500">{t('dashboard.totalSavings')}</span>
            <span className="num font-extrabold text-pine-700">{formatMoney(summary.savings)}</span>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

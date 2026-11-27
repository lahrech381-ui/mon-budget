import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Landmark,
  PiggyBank,
  Printer,
  ReceiptText,
  TrendingUp,
} from 'lucide-react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { CategoryIcon } from '../components/CategoryIcon'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Progress } from '../components/ui/Progress'
import { Select } from '../components/ui/Select'
import {
  actualBySubcategory,
  computeBudgetSummary,
  expensesForMonth,
  getAnnualTotals,
  getAvailableYears,
  getMonthlyHistory,
  getSubcategoryBudget,
  getYearHistory,
} from '../lib/calculations'
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  PAYMENT_LABEL_KEYS,
  SUBCATEGORY_META,
} from '../lib/constants'
import { getVisibleSubcategories } from '../lib/profile'
import {
  exportBudgetExcel,
  exportBudgetPdf,
  printBudgetReport,
} from '../lib/export'
import {
  cn,
  formatDate,
  formatMonth,
  formatMonthShort,
  formatPercent,
} from '../lib/utils'

const STATUS_VARIANTS = {
  ok: 'success',
  warning: 'warning',
  exceeded: 'danger',
} as const

const STATUS_KEYS = {
  ok: 'reports.budgetRespected',
  warning: 'reports.budgetWarning',
  exceeded: 'reports.budgetExceeded',
} as const

export function ReportsPage() {
  const {
    activeProfile,
    state,
    t,
    language,
    formatMoney,
    toast,
  } = useApp()
  const [reportLanguage, setReportLanguage] = useState<'fr' | 'ar'>(language)
  const [year, setYear] = useState(Number(state.selectedMonth.slice(0, 4)))
  const [exporting, setExporting] = useState<'excel' | 'pdf' | 'print' | null>(null)

  const month = state.selectedMonth

  useEffect(() => {
    setReportLanguage(language)
  }, [language])

  useEffect(() => {
    setYear(Number(month.slice(0, 4)))
  }, [month])

  const summary = useMemo(
    () => (activeProfile ? computeBudgetSummary(activeProfile, month) : null),
    [activeProfile, month],
  )
  const expenses = useMemo(
    () =>
      activeProfile
        ? expensesForMonth(activeProfile, month).sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [activeProfile, month],
  )
  const history = useMemo(
    () => (activeProfile ? getMonthlyHistory(activeProfile, month).slice(-8) : []),
    [activeProfile, month],
  )
  const annualPoints = useMemo(
    () => (activeProfile ? getYearHistory(activeProfile, year, month) : []),
    [activeProfile, year, month],
  )
  const annualTotals = useMemo(
    () => (activeProfile ? getAnnualTotals(activeProfile, year) : { income: 0, spending: 0, savings: 0, actual: 0, months: 0 }),
    [activeProfile, year],
  )
  const years = useMemo(
    () => (activeProfile ? getAvailableYears(activeProfile, month) : [Number(month.slice(0, 4))]),
    [activeProfile, month],
  )
  const actuals = useMemo(
    () => (activeProfile ? actualBySubcategory(activeProfile, month) : null),
    [activeProfile, month],
  )
  const visibleSubs = useMemo(
    () => (activeProfile ? getVisibleSubcategories(activeProfile.settings) : []),
    [activeProfile],
  )

  if (!activeProfile || !summary || !actuals) return null

  const comparisonData = history.map((point) => ({
    name: formatMonthShort(point.month, language),
    spending: point.spending,
    savings: point.savings,
    budget: point.budget,
  }))

  async function handleExport(type: 'excel' | 'pdf' | 'print') {
    if (!activeProfile) return
    setExporting(type)
    try {
      if (type === 'excel') {
        await exportBudgetExcel(activeProfile, month, reportLanguage)
      } else if (type === 'pdf') {
        toast(t('reports.generating'), 'info')
        await exportBudgetPdf(activeProfile, month, reportLanguage)
      } else {
        const opened = printBudgetReport(activeProfile, month, reportLanguage)
        if (!opened) throw new Error('Popup blocked')
      }
      toast(t('reports.exported'))
    } catch (error) {
      console.error(error)
      toast(t('reports.exportError'), 'error')
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatMonth(month, language)}
        title={t('reports.title')}
        subtitle={t('reports.subtitle')}
        actions={
          <>
            <div className="relative hidden items-center sm:flex">
              <FileText className="pointer-events-none absolute start-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <Select
                value={reportLanguage}
                onChange={(event) => setReportLanguage(event.target.value as 'fr' | 'ar')}
                aria-label={t('reports.exportPdfLanguage')}
                className="h-10 w-36 ps-9 text-xs font-semibold"
              >
                <option value="fr">{t('reports.french')}</option>
                <option value="ar">{t('reports.arabic')}</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={() => handleExport('excel')} disabled={Boolean(exporting)}>
              <FileSpreadsheet className="h-4 w-4" />
              {exporting === 'excel' ? t('common.loading') : t('reports.exportExcel')}
            </Button>
            <Button variant="secondary" onClick={() => handleExport('pdf')} disabled={Boolean(exporting)}>
              <Download className="h-4 w-4" />
              {exporting === 'pdf' ? t('reports.generating') : t('reports.exportPdf')}
            </Button>
            <Button variant="primary" onClick={() => handleExport('print')} disabled={Boolean(exporting)}>
              <Printer className="h-4 w-4" />
              {t('reports.print')}
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2 rounded-xl bg-navy-50 px-3 py-2 text-[11px] text-navy-500">
        <FileText className="h-3.5 w-3.5 shrink-0" />
        {t('reports.exportHint')}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-navy-400">
            <TrendingUp className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('dashboard.totalIncome')}</p>
          </div>
          <p className="num mt-2 text-xl font-extrabold text-navy-900">{formatMoney(summary.totalIncome)}</p>
          <p className="mt-1 text-[10px] text-navy-400">{formatMonth(month, language)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-navy-400">
            <ReceiptText className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('dashboard.totalExpenses')}</p>
          </div>
          <p className="num mt-2 text-xl font-extrabold text-navy-900">{formatMoney(summary.spending)}</p>
          <p className="mt-1 text-[10px] text-navy-400">{t('dashboard.excludingSavings')}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-pine-600">
            <PiggyBank className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('dashboard.totalSavings')}</p>
          </div>
          <p className="num mt-2 text-xl font-extrabold text-pine-700">{formatMoney(summary.savings)}</p>
          <p className="mt-1 text-[10px] text-navy-400">{t('reports.savingsRate')} · {formatPercent(summary.savingsRate, language)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-navy-400">
            <Landmark className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('dashboard.remaining')}</p>
          </div>
          <p className={cn('num mt-2 text-xl font-extrabold', summary.remaining < 0 ? 'text-coral' : 'text-navy-900')}>
            {formatMoney(summary.remaining)}
          </p>
          <p className="mt-1 text-[10px] text-navy-400">{t('dashboard.remainingHint')}</p>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>{t('reports.categoryDetail')}</CardTitle>
              <CardDescription>{t('reports.reportFor', { month: formatMonth(month, language) })}</CardDescription>
            </div>
            <Badge variant="outline">{t('reports.monthly')}</Badge>
          </CardHeader>
          <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse">
                <thead>
                  <tr className="border-y border-navy-100 bg-navy-50/50 text-[10px] font-bold uppercase tracking-wide text-navy-400">
                    <th className="px-5 py-2.5 text-start">{t('reports.category')}</th>
                    <th className="px-3 py-2.5 text-end">{t('reports.rate')}</th>
                    <th className="px-3 py-2.5 text-end">{t('reports.budget')}</th>
                    <th className="px-3 py-2.5 text-end">{t('reports.actual')}</th>
                    <th className="px-3 py-2.5 text-end">{t('reports.difference')}</th>
                    <th className="px-5 py-2.5 text-start">{t('reports.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.categories.map((item) => (
                    <tr key={item.id} className="border-b border-navy-50 last:border-0">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <CategoryIcon category={item.id} size="sm" />
                          <div>
                            <p className="text-xs font-bold text-navy-900">{t(CATEGORY_META[item.id].labelKey as never)}</p>
                            <div className="mt-1 w-28">
                              <Progress value={item.ratio} status={item.status} className="h-1.5" />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="num px-3 py-3 text-end text-xs font-semibold text-navy-600">
                        {formatPercent(item.percentage, language)}
                      </td>
                      <td className="num px-3 py-3 text-end text-xs text-navy-600">{formatMoney(item.budget)}</td>
                      <td className="num px-3 py-3 text-end text-xs font-bold text-navy-900">{formatMoney(item.actual)}</td>
                      <td className={cn('num px-3 py-3 text-end text-xs font-bold', item.remaining < 0 ? 'text-coral' : 'text-pine-700')}>
                        {formatMoney(item.remaining)}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={STATUS_VARIANTS[item.status]}>{t(STATUS_KEYS[item.status] as never)}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-navy-100 bg-navy-50/40 text-xs font-extrabold">
                    <td className="px-5 py-3 text-navy-900">{t('common.total')}</td>
                    <td className="num px-3 py-3 text-end text-navy-900">{formatPercent(100, language)}</td>
                    <td className="num px-3 py-3 text-end text-navy-900">{formatMoney(summary.totalBudget)}</td>
                    <td className="num px-3 py-3 text-end text-navy-900">{formatMoney(summary.totalActual)}</td>
                    <td className={cn('num px-3 py-3 text-end', summary.totalIncome - summary.totalActual < 0 ? 'text-coral' : 'text-pine-700')}>
                      {formatMoney(summary.totalIncome - summary.totalActual)}
                    </td>
                    <td className="px-5 py-3" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('reports.comparison')}</CardTitle>
            <CardDescription>{t('dashboard.trend')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={comparisonData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f5" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#6794b1' }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 9, fill: '#6794b1' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => formatMoney(Number(value), true)}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value) => formatMoney(Number(value))}
                    labelStyle={{ fontSize: 11, fontWeight: 700, color: '#0b1f33' }}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e4ecf2', fontSize: 11 }}
                  />
                  <Bar dataKey="spending" name={t('common.expenses')} fill="#0b1f33" radius={[5, 5, 0, 0]} barSize={12} />
                  <Bar dataKey="savings" name={t('common.savings')} fill="#059670" radius={[5, 5, 0, 0]} barSize={12} />
                  <Line
                    type="monotone"
                    dataKey="budget"
                    name={t('common.budget')}
                    stroke="#e5b45b"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[10px] font-semibold text-navy-500">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-navy-900" />{t('common.expenses')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-pine-500" />{t('common.savings')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-gold" />{t('common.budget')}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>{t('reports.annual')}</CardTitle>
              <CardDescription>{t('reports.yearlyOverview')} · {year}</CardDescription>
            </div>
            <Select
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              className="h-9 w-24 text-xs font-semibold"
              aria-label={t('common.year')}
            >
              {years.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
          </CardHeader>
          <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-y border-navy-100 bg-navy-50/50 text-[10px] font-bold uppercase tracking-wide text-navy-400">
                    <th className="px-5 py-2.5 text-start">{t('reports.month')}</th>
                    <th className="px-3 py-2.5 text-end">{t('common.income')}</th>
                    <th className="px-3 py-2.5 text-end">{t('common.expenses')}</th>
                    <th className="px-3 py-2.5 text-end">{t('common.savings')}</th>
                    <th className="px-5 py-2.5 text-end">{t('reports.remaining')}</th>
                  </tr>
                </thead>
                <tbody>
                  {annualPoints.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-xs text-navy-400">
                        {t('reports.noData')}
                      </td>
                    </tr>
                  ) : (
                    annualPoints.map((point) => (
                      <tr key={point.month} className="border-b border-navy-50 last:border-0">
                        <td className="px-5 py-2.5 text-xs font-semibold text-navy-700">{formatMonth(point.month, language)}</td>
                        <td className="num px-3 py-2.5 text-end text-xs text-navy-600">{formatMoney(point.income)}</td>
                        <td className="num px-3 py-2.5 text-end text-xs text-navy-600">{formatMoney(point.spending)}</td>
                        <td className="num px-3 py-2.5 text-end text-xs font-bold text-pine-700">{formatMoney(point.savings)}</td>
                        <td className={cn('num px-5 py-2.5 text-end text-xs font-bold', point.remaining < 0 ? 'text-coral' : 'text-navy-900')}>
                          {formatMoney(point.remaining)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-navy-100 bg-navy-50/40 text-xs font-extrabold">
                    <td className="px-5 py-3 text-navy-900">{t('reports.annualTotal')}</td>
                    <td className="num px-3 py-3 text-end text-navy-900">{formatMoney(annualTotals.income)}</td>
                    <td className="num px-3 py-3 text-end text-navy-900">{formatMoney(annualTotals.spending)}</td>
                    <td className="num px-3 py-3 text-end text-pine-700">{formatMoney(annualTotals.savings)}</td>
                    <td className="num px-5 py-3 text-end text-navy-900">{formatMoney(annualTotals.income - annualTotals.actual)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
              <div className="rounded-xl bg-navy-50 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wide text-navy-400">{t('reports.monthlyAverage')}</p>
                <p className="num mt-1 text-sm font-extrabold text-navy-900">
                  {formatMoney(annualTotals.months > 0 ? annualTotals.spending / annualTotals.months : 0)}
                </p>
              </div>
              <div className="rounded-xl bg-pine-50 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wide text-pine-600">{t('reports.monthsWithData')}</p>
                <p className="num mt-1 text-sm font-extrabold text-pine-800">{annualTotals.months}</p>
              </div>
              <div className="rounded-xl bg-navy-50 p-3">
                <p className="text-[9px] font-bold uppercase tracking-wide text-navy-400">{t('reports.savingsRate')}</p>
                <p className="num mt-1 text-sm font-extrabold text-navy-900">
                  {formatPercent(annualTotals.income > 0 ? (annualTotals.savings / annualTotals.income) * 100 : 0, language)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('reports.categoryDetail')}</CardTitle>
            <CardDescription>{t('reports.subcategory')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {CATEGORY_ORDER.map((category) => {
              const subs = CATEGORY_META[category].subcategories.filter((sub) => visibleSubs.includes(sub))
              return (
                <div key={category} className="rounded-xl border border-navy-100 p-3">
                  <div className="flex items-center gap-2">
                    <CategoryIcon category={category} size="sm" />
                    <p className="text-xs font-extrabold text-navy-900">{t(CATEGORY_META[category].labelKey as never)}</p>
                    <span className="num ms-auto text-[10px] font-bold text-navy-500">
                      {formatMoney(summary.categories.find((item) => item.id === category)?.actual ?? 0)}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {subs.map((sub) => {
                      const budget = getSubcategoryBudget(activeProfile, sub)
                      return (
                        <div key={sub} className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="text-navy-500">{t(SUBCATEGORY_META[sub].labelKey as never)}</span>
                          <span className="num font-semibold text-navy-700">
                            {formatMoney(actuals[sub] ?? 0)}
                            {budget > 0 && <span className="font-normal text-navy-400"> / {formatMoney(budget)}</span>}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-start justify-between">
          <div>
            <CardTitle>{t('reports.expenseDetail')}</CardTitle>
            <CardDescription>{t('expenses.count', { count: expenses.length })} · {formatMonth(month, language)}</CardDescription>
          </div>
          <Badge variant="outline"><BarChart3 className="h-3 w-3" />{t('common.report')}</Badge>
        </CardHeader>
        <CardContent className="px-0 pb-0 sm:px-0 sm:pb-0">
          {expenses.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-navy-400">{t('reports.noExpensesThisMonth')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr className="border-y border-navy-100 bg-navy-50/50 text-[10px] font-bold uppercase tracking-wide text-navy-400">
                    <th className="px-5 py-2.5 text-start">{t('common.date')}</th>
                    <th className="px-3 py-2.5 text-start">{t('common.description')}</th>
                    <th className="px-3 py-2.5 text-start">{t('common.category')}</th>
                    <th className="px-3 py-2.5 text-start">{t('common.paymentMethod')}</th>
                    <th className="px-5 py-2.5 text-end">{t('common.amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense.id} className="border-b border-navy-50 last:border-0">
                      <td className="whitespace-nowrap px-5 py-2.5 text-[11px] text-navy-500">{formatDate(expense.date, language)}</td>
                      <td className="px-3 py-2.5">
                        <p className="text-xs font-semibold text-navy-900">{expense.description}</p>
                        <p className="text-[10px] text-navy-400">{t(SUBCATEGORY_META[expense.subcategory].labelKey as never)}</p>
                      </td>
                      <td className="px-3 py-2.5"><Badge variant="outline">{t(CATEGORY_META[expense.category].labelKey as never)}</Badge></td>
                      <td className="px-3 py-2.5 text-[11px] text-navy-500">{t(PAYMENT_LABEL_KEYS[expense.paymentMethod] as never)}</td>
                      <td className="num px-5 py-2.5 text-end text-xs font-extrabold text-navy-900">{formatMoney(expense.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-navy-400">
        <CheckCircle2 className="h-3.5 w-3.5 text-pine-500" />
        {t('reports.exportHint')}
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import {
  CalendarDays,
  Eye,
  EyeOff,
  Filter,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { CategoryIcon } from '../components/CategoryIcon'
import { EmptyState } from '../components/EmptyState'
import { Card, CardContent } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  PAYMENT_LABEL_KEYS,
  PAYMENT_METHODS,
  SUBCATEGORY_META,
} from '../lib/constants'
import { expensesForMonth, isExpenseHidden } from '../lib/calculations'
import { formatDate, formatMonth, formatNumber, cn, isValidMonth } from '../lib/utils'
import type { CategoryId, Expense, PaymentMethod } from '../types'

export function ExpensesPage() {
  const {
    activeProfile,
    state,
    t,
    language,
    formatMoney,
    openExpenseDialog,
    deleteExpense,
    setMonth,
    toast,
  } = useApp()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryId>('all')
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all')
  const [showHidden, setShowHidden] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null)

  const allExpenses = useMemo(
    () =>
      activeProfile
        ? expensesForMonth(activeProfile, state.selectedMonth, { includeHidden: true }).sort(
            (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
          )
        : [],
    [activeProfile, state.selectedMonth],
  )

  const hiddenCount = useMemo(
    () => (activeProfile ? allExpenses.filter((expense) => isExpenseHidden(expense, activeProfile)).length : 0),
    [activeProfile, allExpenses],
  )

  const monthVisible = useMemo(
    () => (activeProfile ? allExpenses.filter((expense) => !isExpenseHidden(expense, activeProfile)) : []),
    [activeProfile, allExpenses],
  )

  const filtered = useMemo(() => {
    if (!activeProfile) return []
    const term = search.trim().toLowerCase()
    return allExpenses
      .filter((expense) => showHidden || !isExpenseHidden(expense, activeProfile))
      .filter((expense) => categoryFilter === 'all' || expense.category === categoryFilter)
      .filter((expense) => methodFilter === 'all' || expense.paymentMethod === methodFilter)
      .filter((expense) => {
        if (!term) return true
        return (
          expense.description.toLowerCase().includes(term) ||
          String(expense.amount).includes(term) ||
          t(SUBCATEGORY_META[expense.subcategory].labelKey as never).toLowerCase().includes(term)
        )
      })
  }, [activeProfile, allExpenses, search, categoryFilter, methodFilter, showHidden, t])

  if (!activeProfile) return null

  const monthTotal = monthVisible.reduce((sum, expense) => sum + expense.amount, 0)
  const filteredTotal = filtered.reduce((sum, expense) => sum + expense.amount, 0)
  const hasFilters = search.trim() !== '' || categoryFilter !== 'all' || methodFilter !== 'all' || showHidden

  function clearFilters() {
    setSearch('')
    setCategoryFilter('all')
    setMethodFilter('all')
    setShowHidden(false)
  }

  function confirmDelete() {
    if (!deleteTarget) return
    deleteExpense(deleteTarget.id)
    setDeleteTarget(null)
    toast(t('toast.expenseDeleted'))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatMonth(state.selectedMonth, language)}
        title={t('expenses.title')}
        subtitle={t('expenses.subtitle')}
        actions={
          <Button variant="success" onClick={() => openExpenseDialog()}>
            <Plus className="h-4 w-4" strokeWidth={3} />
            {t('expenses.add')}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('expenses.monthTotal')}</p>
          <p className="num mt-1 text-xl font-extrabold text-navy-900">{formatMoney(monthTotal)}</p>
          <p className="mt-1 text-[11px] text-navy-400">{formatMonth(state.selectedMonth, language)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('common.expenses')}</p>
          <p className="num mt-1 text-xl font-extrabold text-navy-900">{formatNumber(monthVisible.length, language)}</p>
          <p className="mt-1 text-[11px] text-navy-400">
            {t('dashboard.totalExpenses')} · {formatMoney(monthTotal, true)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('expenses.results', { count: filtered.length })}</p>
          <p className="num mt-1 text-xl font-extrabold text-pine-700">{formatMoney(filteredTotal)}</p>
          <p className="mt-1 text-[11px] text-navy-400">{t('common.filters')}</p>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('expenses.searchPlaceholder')}
                className="ps-9"
                aria-label={t('common.search')}
              />
            </div>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <Input
                type="month"
                value={state.selectedMonth}
                onChange={(event) => {
                  if (isValidMonth(event.target.value)) setMonth(event.target.value)
                }}
                className="ps-9 text-xs font-semibold"
                aria-label={t('aria.monthSelector')}
              />
            </div>
            <Select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as 'all' | CategoryId)}
              aria-label={t('expenses.filterCategory')}
            >
              <option value="all">{t('expenses.allCategories')}</option>
              {CATEGORY_ORDER.map((category) => (
                <option key={category} value={category}>
                  {t(CATEGORY_META[category].labelKey as never)}
                </option>
              ))}
            </Select>
            <Select
              value={methodFilter}
              onChange={(event) => setMethodFilter(event.target.value as 'all' | PaymentMethod)}
              aria-label={t('expenses.filterMethod')}
            >
              <option value="all">{t('expenses.allMethods')}</option>
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {t(PAYMENT_LABEL_KEYS[method] as never)}
                </option>
              ))}
            </Select>
            <div className="flex items-center gap-2">
              {hasFilters && (
                <Button variant="ghost" size="icon" onClick={clearFilters} aria-label={t('expenses.clearFilters')}>
                  <X className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant={showHidden ? 'subtle' : 'secondary'}
                size="md"
                onClick={() => setShowHidden((current) => !current)}
                className="whitespace-nowrap"
              >
                {showHidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span className="hidden xl:inline">{t('expenses.showHidden')}</span>
                {hiddenCount > 0 && (
                  <span className="rounded-full bg-navy-900 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {hiddenCount}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {hiddenCount > 0 && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-navy-50 px-3 py-2 text-[11px] leading-relaxed text-navy-500">
              <Filter className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t('expenses.hiddenNotice')}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={t('expenses.empty')}
            description={t('expenses.emptyHint')}
            action={
              <div className="flex gap-2">
                {hasFilters && (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    {t('expenses.clearFilters')}
                  </Button>
                )}
                <Button variant="success" size="sm" onClick={() => openExpenseDialog()}>
                  <Plus className="h-3.5 w-3.5" />
                  {t('expenses.add')}
                </Button>
              </div>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] border-collapse text-start">
                <thead>
                  <tr className="border-b border-navy-100 bg-navy-50/50 text-[10px] font-bold uppercase tracking-wide text-navy-400">
                    <th className="px-5 py-3 text-start">{t('expenses.table.date')}</th>
                    <th className="px-3 py-3 text-start">{t('expenses.table.description')}</th>
                    <th className="px-3 py-3 text-start">{t('expenses.table.category')}</th>
                    <th className="px-3 py-3 text-start">{t('expenses.table.payment')}</th>
                    <th className="px-3 py-3 text-end">{t('expenses.table.amount')}</th>
                    <th className="px-5 py-3 text-end">{t('expenses.table.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((expense) => {
                    const hidden = isExpenseHidden(expense, activeProfile)
                    return (
                      <tr
                        key={expense.id}
                        className={cn(
                          'group border-b border-navy-50 transition-colors last:border-0 hover:bg-navy-50/40',
                          hidden && 'opacity-55',
                        )}
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-navy-500">
                          {formatDate(expense.date, language)}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <CategoryIcon category={expense.category} size="sm" />
                            <div className="min-w-0">
                              <p className="max-w-[220px] truncate text-xs font-bold text-navy-900">
                                {expense.description}
                              </p>
                              <p className="text-[10px] text-navy-400">
                                {t(SUBCATEGORY_META[expense.subcategory].labelKey as never)}
                                {hidden && (
                                  <span className="ms-2 rounded-full bg-navy-100 px-1.5 py-0.5 text-[9px] font-bold text-navy-500">
                                    {t('expenses.hidden')}
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <Badge variant="outline">{t(CATEGORY_META[expense.category].labelKey as never)}</Badge>
                        </td>
                        <td className="px-3 py-3.5 text-xs text-navy-500">
                          {t(PAYMENT_LABEL_KEYS[expense.paymentMethod] as never)}
                        </td>
                        <td className="num px-3 py-3.5 text-end text-sm font-extrabold text-navy-900">
                          {formatMoney(expense.amount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => openExpenseDialog(expense)}
                              aria-label={t('aria.editExpense')}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeleteTarget(expense)}
                              className="text-navy-400 hover:bg-coral/10 hover:text-coral"
                              aria-label={t('aria.deleteExpense')}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-navy-50 md:hidden">
              {filtered.map((expense) => {
                const hidden = isExpenseHidden(expense, activeProfile)
                return (
                  <div key={expense.id} className={cn('p-4', hidden && 'opacity-55')}>
                    <div className="flex items-start gap-3">
                      <CategoryIcon category={expense.category} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-navy-900">{expense.description}</p>
                            <p className="mt-0.5 text-[10px] text-navy-400">
                              {t(SUBCATEGORY_META[expense.subcategory].labelKey as never)} · {formatDate(expense.date, language)}
                            </p>
                          </div>
                          <span className="num shrink-0 text-sm font-extrabold text-navy-900">
                            {formatMoney(expense.amount)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline">{t(CATEGORY_META[expense.category].labelKey as never)}</Badge>
                            <span className="text-[10px] text-navy-400">
                              {t(PAYMENT_LABEL_KEYS[expense.paymentMethod] as never)}
                            </span>
                            {hidden && <Badge variant="default">{t('expenses.hidden')}</Badge>}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon-sm" onClick={() => openExpenseDialog(expense)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeleteTarget(expense)}
                              className="text-coral"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </Card>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={t('expenses.deleteTitle')}
        description={t('expenses.deleteMessage')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" />
              {t('common.delete')}
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="rounded-2xl bg-navy-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CategoryIcon category={deleteTarget.category} size="sm" />
                <div>
                  <p className="text-sm font-bold text-navy-900">{deleteTarget.description}</p>
                  <p className="text-[11px] text-navy-400">{formatDate(deleteTarget.date, language)}</p>
                </div>
              </div>
              <span className="num text-sm font-extrabold text-coral">{formatMoney(deleteTarget.amount)}</span>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, CircleDollarSign, Info } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Dialog } from './ui/Dialog'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Label } from './ui/Label'
import { Select } from './ui/Select'
import { Textarea } from './ui/Textarea'
import { CATEGORY_META, CATEGORY_ORDER, PAYMENT_LABEL_KEYS, PAYMENT_METHODS, SUBCATEGORY_META } from '../lib/constants'
import { createExpense, getVisibleSubcategories } from '../lib/profile'
import { donationSuggestedAmount } from '../lib/calculations'
import type { CategoryId, PaymentMethod, SubcategoryId } from '../types'
import { currentMonthKey, formatDate, todayISO } from '../lib/utils'

export function ExpenseDialog() {
  const {
    expenseDialogOpen,
    editingExpense,
    closeExpenseDialog,
    activeProfile,
    addExpense,
    updateExpense,
    t,
    language,
    formatMoney,
    toast,
    state,
  } = useApp()

  const [date, setDate] = useState(todayISO())
  const [category, setCategory] = useState<CategoryId>('housing')
  const [subcategory, setSubcategory] = useState<SubcategoryId>('groceries')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const visibleSubcategories = useMemo(() => {
    if (!activeProfile) return []
    const list = getVisibleSubcategories(activeProfile.settings, category)
    if (
      editingExpense &&
      editingExpense.category === category &&
      !list.includes(editingExpense.subcategory)
    ) {
      return [editingExpense.subcategory, ...list]
    }
    return list
  }, [activeProfile, category, editingExpense])

  useEffect(() => {
    if (!expenseDialogOpen || !activeProfile) return
    if (editingExpense) {
      setDate(editingExpense.date)
      setCategory(editingExpense.category)
      setSubcategory(editingExpense.subcategory)
      setDescription(editingExpense.description)
      setAmount(String(editingExpense.amount))
      setPaymentMethod(editingExpense.paymentMethod)
    } else {
      const defaultDay =
        state.selectedMonth === currentMonthKey()
          ? Math.min(new Date().getDate(), 28)
          : 1
      setDate(`${state.selectedMonth}-${String(defaultDay).padStart(2, '0')}`)
      setCategory('housing')
      setSubcategory(getVisibleSubcategories(activeProfile.settings, 'housing')[0] ?? 'groceries')
      setDescription('')
      setAmount('')
      setPaymentMethod('card')
    }
    setErrors({})
  }, [expenseDialogOpen, editingExpense, activeProfile, state.selectedMonth])

  useEffect(() => {
    if (!visibleSubcategories.includes(subcategory) && visibleSubcategories[0]) {
      setSubcategory(visibleSubcategories[0])
    }
  }, [visibleSubcategories, subcategory])

  if (!activeProfile) return null

  const suggestedDonation = donationSuggestedAmount(activeProfile)

  function handleCategoryChange(next: CategoryId) {
    setCategory(next)
    const first = getVisibleSubcategories(activeProfile!.settings, next)[0]
    if (first) setSubcategory(first)
    if (next === 'donation' && !amount) {
      setAmount(String(suggestedDonation || ''))
    }
  }

  function validate(): boolean {
    const next: Record<string, string> = {}
    if (!description.trim()) next.description = t('expenses.validation.description')
    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) next.amount = t('expenses.validation.amount')
    if (!date || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) next.date = t('expenses.validation.date')
    if (!visibleSubcategories.includes(subcategory)) next.subcategory = t('expenses.validation.subcategory')
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!validate()) return
    const payload = {
      category,
      subcategory,
      amount: Number(amount),
      description: description.trim(),
      date,
      paymentMethod,
    }

    if (editingExpense) {
      updateExpense({
        ...editingExpense,
        ...payload,
        updatedAt: new Date().toISOString(),
      })
      toast(t('toast.expenseUpdated'))
    } else {
      addExpense(createExpense(payload))
      toast(t('toast.expenseAdded'))
    }
    closeExpenseDialog()
  }

  return (
    <Dialog
      open={expenseDialogOpen}
      onOpenChange={(open) => {
        if (!open) closeExpenseDialog()
      }}
      title={editingExpense ? t('expenses.edit') : t('expenses.new')}
      description={t('expenses.amountHint', { currency: activeProfile.settings.currency })}
      footer={
        <>
          <Button variant="secondary" onClick={closeExpenseDialog}>
            {t('common.cancel')}
          </Button>
          <Button variant="success" onClick={handleSubmit}>
            {editingExpense ? t('common.save') : t('expenses.add')}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-1">
          <Label htmlFor="expense-date">{t('common.date')}</Label>
          <div className="relative">
            <Input
              id="expense-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              invalid={Boolean(errors.date)}
              className="pe-10"
            />
            <CalendarDays className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          </div>
          {errors.date && <p className="mt-1 text-xs font-medium text-coral">{errors.date}</p>}
          {date && <p className="mt-1 text-xs text-navy-400">{formatDate(date, language)}</p>}
        </div>

        <div className="sm:col-span-1">
          <Label htmlFor="expense-amount">{t('common.amount')}</Label>
          <div className="relative">
            <Input
              id="expense-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder={t('expenses.amountPlaceholder')}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              invalid={Boolean(errors.amount)}
              className="ps-10 num"
            />
            <CircleDollarSign className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          </div>
          {errors.amount && <p className="mt-1 text-xs font-medium text-coral">{errors.amount}</p>}
        </div>

        <div>
          <Label htmlFor="expense-category">{t('common.category')}</Label>
          <Select
            id="expense-category"
            value={category}
            onChange={(event) => handleCategoryChange(event.target.value as CategoryId)}
          >
            {CATEGORY_ORDER.map((id) => (
              <option key={id} value={id}>
                {t(CATEGORY_META[id].labelKey as never)}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="expense-subcategory">{t('common.subcategory')}</Label>
          <Select
            id="expense-subcategory"
            value={subcategory}
            onChange={(event) => setSubcategory(event.target.value as SubcategoryId)}
            invalid={Boolean(errors.subcategory)}
          >
            {visibleSubcategories.map((id) => (
              <option key={id} value={id}>
                {t(SUBCATEGORY_META[id].labelKey as never)}
              </option>
            ))}
          </Select>
          {errors.subcategory && <p className="mt-1 text-xs font-medium text-coral">{errors.subcategory}</p>}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="expense-description">{t('common.description')}</Label>
          <Textarea
            id="expense-description"
            rows={2}
            placeholder={t('expenses.descriptionPlaceholder')}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="min-h-20"
          />
          {errors.description && <p className="mt-1 text-xs font-medium text-coral">{errors.description}</p>}
        </div>

        <div>
          <Label htmlFor="expense-payment">{t('common.paymentMethod')}</Label>
          <Select
            id="expense-payment"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {t(PAYMENT_LABEL_KEYS[method] as never)}
              </option>
            ))}
          </Select>
        </div>

        {category === 'donation' && suggestedDonation > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-gold/10 px-3 py-2 text-xs font-medium text-[#8c6114] sm:col-span-1">
            <Info className="h-4 w-4 shrink-0" />
            <span className="flex-1">
              {t('expenses.autoDonationHint', { amount: formatMoney(suggestedDonation) })}
            </span>
            <button
              type="button"
              className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-navy-800 shadow-sm"
              onClick={() => setAmount(String(suggestedDonation))}
            >
              {t('common.apply')}
            </button>
          </div>
        )}
      </form>
    </Dialog>
  )
}

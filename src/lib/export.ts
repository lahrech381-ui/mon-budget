import type { BudgetProfile, CategoryId, Expense } from '../types'
import { translate, type TranslationKey } from './i18n'
import {
  computeBudgetSummary,
  expensesForMonth,
  getMonthlyHistory,
  getYearHistory,
  actualBySubcategory,
  getSubcategoryBudget,
} from './calculations'
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  PAYMENT_LABEL_KEYS,
  SUBCATEGORY_META,
} from './constants'
import { getVisibleSubcategories } from './profile'
import {
  formatCurrency,
  formatDate,
  formatMonth,
  formatMonthShort,
  formatNumber,
  formatPercent,
  todayISO,
} from './utils'

function tr(language: 'fr' | 'ar', key: TranslationKey, params?: Record<string, string | number>) {
  return translate(language, key, params)
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function statusLabel(language: 'fr' | 'ar', status: 'ok' | 'warning' | 'exceeded'): string {
  if (status === 'exceeded') return tr(language, 'reports.budgetExceeded')
  if (status === 'warning') return tr(language, 'reports.budgetWarning')
  return tr(language, 'reports.budgetRespected')
}

const REPORT_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');
.mb-report {
  --navy: #0b1f33;
  --navy-2: #35607c;
  --green: #059670;
  --mint: #ecfdf6;
  --line: #e4ecf2;
  --soft: #f6f8f7;
  --coral: #e46b5d;
  --gold: #c18b2c;
  background: #ffffff;
  color: #0b1f33;
  font-family: 'Manrope', 'Cairo', Arial, sans-serif;
  font-size: 11px;
  line-height: 1.45;
  width: 794px;
  padding: 38px 40px 42px;
  box-sizing: border-box;
  direction: ltr;
}
.mb-report[dir='rtl'] {
  direction: rtl;
  font-family: 'Cairo', 'Manrope', Arial, sans-serif;
}
.mb-report * { box-sizing: border-box; }
.mb-report .r-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 20px;
  border-bottom: 2px solid var(--navy);
}
.mb-report .r-brand { display: flex; align-items: center; gap: 10px; }
.mb-report .r-logo {
  width: 38px; height: 38px; border-radius: 11px; background: var(--navy);
  color: #6ee7bf; display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 13px; letter-spacing: -.5px;
}
.mb-report .r-brand-name { font-weight: 800; font-size: 14px; line-height: 1.1; }
.mb-report .r-brand-tag { font-size: 9px; color: #6794b1; margin-top: 3px; }
.mb-report .r-title { text-align: end; }
.mb-report .r-title h1 { margin: 0; font-size: 24px; letter-spacing: -.7px; line-height: 1.15; }
.mb-report .r-title p { margin: 4px 0 0; color: var(--navy-2); font-weight: 600; font-size: 11px; }
.mb-report .r-meta {
  display: flex; flex-wrap: wrap; gap: 18px; padding: 12px 0 18px;
  border-bottom: 1px solid var(--line); color: #477897; font-size: 9.5px;
}
.mb-report .r-meta strong { color: var(--navy); font-weight: 700; }
.mb-report .r-kpis {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; margin: 18px 0 22px;
}
.mb-report .r-kpi {
  border: 1px solid var(--line); border-radius: 12px; padding: 11px 12px;
  background: var(--soft);
}
.mb-report .r-kpi.dark { background: var(--navy); border-color: var(--navy); color: #fff; }
.mb-report .r-kpi.green { background: var(--mint); border-color: #c7f1df; }
.mb-report .r-kpi-label { font-size: 8px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: #6794b1; }
.mb-report .r-kpi.dark .r-kpi-label { color: #9ab8cc; }
.mb-report .r-kpi.green .r-kpi-label { color: #059670; }
.mb-report .r-kpi-value { font-size: 16px; font-weight: 800; margin-top: 4px; letter-spacing: -.3px; }
.mb-report .r-kpi-note { font-size: 8.5px; color: #6794b1; margin-top: 2px; }
.mb-report .r-kpi.dark .r-kpi-note { color: #9ab8cc; }
.mb-report h2 {
  font-size: 13px; margin: 22px 0 8px; letter-spacing: -.2px;
  display: flex; align-items: center; gap: 7px;
}
.mb-report h2::before {
  content: ''; width: 4px; height: 15px; border-radius: 2px; background: var(--green);
}
.mb-report table { width: 100%; border-collapse: collapse; font-size: 9.5px; }
.mb-report thead th {
  text-align: start; background: var(--navy); color: #fff; font-weight: 700;
  padding: 7px 8px; font-size: 8.5px;
}
.mb-report thead th:first-child { border-start-start-radius: 7px; border-end-start-radius: 7px; }
.mb-report thead th:last-child { border-start-end-radius: 7px; border-end-end-radius: 7px; }
.mb-report tbody td { padding: 7px 8px; border-bottom: 1px solid #eef2f5; vertical-align: middle; }
.mb-report tbody tr:nth-child(even) td { background: #fbfcfd; }
.mb-report tfoot td { padding: 8px; border-top: 2px solid var(--line); font-weight: 800; }
.mb-report .num { font-variant-numeric: tabular-nums; }
.mb-report .end { text-align: end; }
.mb-report .center { text-align: center; }
.mb-report .muted { color: #6794b1; }
.mb-report .danger { color: var(--coral); font-weight: 700; }
.mb-report .ok { color: var(--green); font-weight: 700; }
.mb-report .warning { color: var(--gold); font-weight: 700; }
.mb-report .bar-wrap { height: 5px; background: #e4ecf2; border-radius: 99px; overflow: hidden; margin-top: 4px; }
.mb-report .bar { height: 100%; border-radius: 99px; background: var(--green); }
.mb-report .bar.warning { background: var(--gold); }
.mb-report .bar.danger { background: var(--coral); }
.mb-report .badge {
  display: inline-block; border-radius: 99px; padding: 2px 7px;
  font-size: 8px; font-weight: 800; white-space: nowrap;
}
.mb-report .badge.ok { background: var(--mint); color: #04785c; }
.mb-report .badge.warning { background: #fdf6e7; color: #8c6114; }
.mb-report .badge.danger { background: #fdf0ee; color: #b8463b; }
.mb-report .r-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.mb-report .r-note {
  margin-top: 18px; border-radius: 10px; background: var(--soft); border: 1px solid var(--line);
  padding: 10px 12px; color: #477897; font-size: 8.5px;
}
.mb-report .r-footer {
  margin-top: 24px; padding-top: 10px; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; gap: 12px;
  color: #9ab8cc; font-size: 8px;
}
.mb-report .r-empty { padding: 18px; text-align: center; color: #6794b1; background: var(--soft); border-radius: 10px; }
.mb-report .sub-row td:first-child { padding-inline-start: 18px; color: #477897; }
@media print {
  @page { size: A4; margin: 0; }
  body { margin: 0; background: #fff; }
  .mb-report { width: 210mm; padding: 14mm 13mm; }
  .mb-report .r-kpi, .mb-report table, .mb-report .r-note { break-inside: avoid; }
}
`

export function buildReportBody(
  profile: BudgetProfile,
  month: string,
  language: 'fr' | 'ar',
  options: { includeExpenses?: boolean; includeHistory?: boolean } = {},
): string {
  const summary = computeBudgetSummary(profile, month)
  const expenses = expensesForMonth(profile, month).sort((a, b) => a.date.localeCompare(b.date))
  const history = getMonthlyHistory(profile, month).slice(-6)
  const currency = profile.settings.currency
  const t = (key: TranslationKey, params?: Record<string, string | number>) => tr(language, key, params)
  const money = (amount: number) => formatCurrency(amount, currency, language)
  const generatedAt = formatDate(todayISO(), language)
  const actuals = actualBySubcategory(profile, month)
  const visibleSubs = getVisibleSubcategories(profile.settings)
  const includeExpenses = options.includeExpenses ?? true
  const includeHistory = options.includeHistory ?? true

  const kpis = [
    { label: t('dashboard.totalIncome'), value: money(summary.totalIncome), note: t('dashboard.salary'), tone: 'dark' },
    { label: t('dashboard.totalExpenses'), value: money(summary.spending), note: t('dashboard.excludingSavings'), tone: '' },
    { label: t('dashboard.totalSavings'), value: money(summary.savings), note: t('dashboard.savingsTarget'), tone: 'green' },
    { label: t('dashboard.remaining'), value: money(summary.remaining), note: t('dashboard.remainingHint'), tone: '' },
  ]

  const categoryRows = summary.categories
    .map((item) => {
      const label = t(CATEGORY_META[item.id].labelKey as TranslationKey)
      const subRows = CATEGORY_META[item.id].subcategories
        .filter((sub) => visibleSubs.includes(sub))
        .map((sub) => {
          const subLabel = t(SUBCATEGORY_META[sub].labelKey as TranslationKey)
          const subBudget = getSubcategoryBudget(profile, sub)
          return `<tr class="sub-row"><td>${escapeHtml(subLabel)}</td><td class="end num">${subBudget ? money(subBudget) : '—'}</td><td class="end num">${money(actuals[sub] ?? 0)}</td><td class="end num">${subBudget ? money(subBudget - (actuals[sub] ?? 0)) : '—'}</td><td></td></tr>`
        })
        .join('')
      return `
        <tr>
          <td><strong>${escapeHtml(label)}</strong></td>
          <td class="end num">${formatPercent(item.percentage, language)}</td>
          <td class="end num">${money(item.budget)}</td>
          <td class="end num">${money(item.actual)}</td>
          <td class="end num ${item.remaining < 0 ? 'danger' : ''}">${money(item.remaining)}</td>
          <td><span class="badge ${item.status}">${statusLabel(language, item.status)}</span></td>
        </tr>
        ${subRows}
      `
    })
    .join('')

  const expenseRows = expenses
    .map(
      (expense) => `
      <tr>
        <td class="muted">${escapeHtml(formatDate(expense.date, language))}</td>
        <td>${escapeHtml(expense.description)}</td>
        <td>${escapeHtml(t(SUBCATEGORY_META[expense.subcategory].labelKey as TranslationKey))}</td>
        <td>${escapeHtml(t(PAYMENT_LABEL_KEYS[expense.paymentMethod] as TranslationKey))}</td>
        <td class="end num">${money(expense.amount)}</td>
      </tr>`,
    )
    .join('')

  const historyRows = history
    .map(
      (point) => `
      <tr>
        <td>${escapeHtml(formatMonth(point.month, language))}</td>
        <td class="end num">${money(point.income)}</td>
        <td class="end num">${money(point.spending)}</td>
        <td class="end num">${money(point.savings)}</td>
        <td class="end num ${point.remaining < 0 ? 'danger' : 'ok'}">${money(point.remaining)}</td>
      </tr>`,
    )
    .join('')

  const year = Number(month.slice(0, 4))
  const annual = getYearHistory(profile, year, month)
  const annualSpending = annual.reduce((sum, item) => sum + item.spending, 0)
  const annualSavings = annual.reduce((sum, item) => sum + item.savings, 0)

  return `
  <div class="r-head">
    <div class="r-brand">
      <div class="r-logo">MB</div>
      <div>
        <div class="r-brand-name">${escapeHtml(t('app.name'))}</div>
        <div class="r-brand-tag">${escapeHtml(t('app.tagline'))}</div>
      </div>
    </div>
    <div class="r-title">
      <h1>${escapeHtml(t('reports.printTitle'))}</h1>
      <p>${escapeHtml(formatMonth(month, language))}</p>
    </div>
  </div>

  <div class="r-meta">
    <span>${escapeHtml(t('common.profile'))} : <strong>${escapeHtml(profile.name)}</strong></span>
    <span>${escapeHtml(t('common.currency'))} : <strong>${escapeHtml(currency)}</strong></span>
    <span>${escapeHtml(t('common.date'))} : <strong>${escapeHtml(generatedAt)}</strong></span>
    <span>${escapeHtml(t('dashboard.consumption'))} : <strong>${formatPercent(summary.consumptionRate, language)}</strong></span>
  </div>

  <div class="r-kpis">
    ${kpis
      .map(
        (kpi) => `
      <div class="r-kpi ${kpi.tone}">
        <div class="r-kpi-label">${escapeHtml(kpi.label)}</div>
        <div class="r-kpi-value num">${escapeHtml(kpi.value)}</div>
        <div class="r-kpi-note">${escapeHtml(kpi.note)}</div>
      </div>`,
      )
      .join('')}
  </div>

  <h2>${escapeHtml(t('reports.categoryDetail'))}</h2>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(t('reports.category'))}</th>
        <th class="end">${escapeHtml(t('reports.rate'))}</th>
        <th class="end">${escapeHtml(t('reports.budget'))}</th>
        <th class="end">${escapeHtml(t('reports.actual'))}</th>
        <th class="end">${escapeHtml(t('reports.remaining'))}</th>
        <th>${escapeHtml(t('reports.status'))}</th>
      </tr>
    </thead>
    <tbody>${categoryRows}</tbody>
    <tfoot>
      <tr>
        <td>${escapeHtml(t('common.total'))}</td>
        <td class="end num">${formatPercent(100, language)}</td>
        <td class="end num">${money(summary.totalBudget)}</td>
        <td class="end num">${money(summary.totalActual)}</td>
        <td class="end num">${money(summary.totalIncome - summary.totalActual)}</td>
        <td></td>
      </tr>
    </tfoot>
  </table>

  ${
    includeHistory
      ? `
  <h2>${escapeHtml(t('reports.comparison'))}</h2>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(t('reports.month'))}</th>
        <th class="end">${escapeHtml(t('common.income'))}</th>
        <th class="end">${escapeHtml(t('common.expenses'))}</th>
        <th class="end">${escapeHtml(t('common.savings'))}</th>
        <th class="end">${escapeHtml(t('reports.remaining'))}</th>
      </tr>
    </thead>
    <tbody>${historyRows || `<tr><td colspan="5" class="r-empty">${escapeHtml(t('reports.noData'))}</td></tr>`}</tbody>
  </table>
  <div class="r-two">
    <div class="r-note">${escapeHtml(t('reports.annualTotal'))} ${year} — ${escapeHtml(t('common.expenses'))} : <strong>${escapeHtml(money(annualSpending))}</strong></div>
    <div class="r-note">${escapeHtml(t('reports.annualTotal'))} ${year} — ${escapeHtml(t('common.savings'))} : <strong>${escapeHtml(money(annualSavings))}</strong></div>
  </div>`
      : ''
  }

  ${
    includeExpenses
      ? `
  <h2>${escapeHtml(t('reports.expenseDetail'))}</h2>
  ${
    expenses.length === 0
      ? `<div class="r-empty">${escapeHtml(t('reports.noExpensesThisMonth'))}</div>`
      : `
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(t('common.date'))}</th>
        <th>${escapeHtml(t('common.description'))}</th>
        <th>${escapeHtml(t('common.subcategory'))}</th>
        <th>${escapeHtml(t('common.paymentMethod'))}</th>
        <th class="end">${escapeHtml(t('common.amount'))}</th>
      </tr>
    </thead>
    <tbody>${expenseRows}</tbody>
  </table>`
  }`
      : ''
  }

  <div class="r-note">${escapeHtml(t('assistant.autoDetect'))} · ${escapeHtml(t('budget.salaryBasis'))} : ${escapeHtml(money(summary.salary))} · ${escapeHtml(t('reports.savingsRate'))} : ${formatPercent(summary.savingsRate, language)}</div>

  <div class="r-footer">
    <span>${escapeHtml(t('reports.generatedBy'))}</span>
    <span>${escapeHtml(formatMonth(month, language))} · ${escapeHtml(currency)}</span>
  </div>
  `
}

export function buildReportHtml(profile: BudgetProfile, month: string, language: 'fr' | 'ar'): string {
  return `<!doctype html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(tr(language, 'reports.printTitle'))} — ${escapeHtml(formatMonth(month, language))}</title>
<style>${REPORT_STYLES}</style>
</head>
<body>
<div class="mb-report" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
${buildReportBody(profile, month, language)}
</div>
</body>
</html>`
}

function sanitizeFilename(value: string): string {
  return value.replace(/[^\w\u0600-\u06FF-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

export async function exportBudgetExcel(
  profile: BudgetProfile,
  month: string,
  language: 'fr' | 'ar',
): Promise<void> {
  const XLSX = await import('xlsx')
  const summary = computeBudgetSummary(profile, month)
  const expenses = expensesForMonth(profile, month).sort((a, b) => a.date.localeCompare(b.date))
  const t = (key: TranslationKey, params?: Record<string, string | number>) => tr(language, key, params)

  const summaryRows: (string | number)[][] = [
    [t('app.name'), t('reports.printTitle')],
    [t('common.profile'), profile.name],
    [t('common.month'), formatMonth(month, language)],
    [t('common.currency'), profile.settings.currency],
    [],
    [t('dashboard.salary'), summary.salary],
    [t('common.otherIncome'), summary.otherIncome],
    [t('dashboard.totalIncome'), summary.totalIncome],
    [t('dashboard.totalExpenses'), summary.spending],
    [t('dashboard.totalSavings'), summary.savings],
    [t('dashboard.remaining'), summary.remaining],
    [t('dashboard.consumption'), summary.consumptionRate / 100],
    [t('reports.savingsRate'), summary.savingsRate / 100],
  ]
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows)
  summarySheet['!cols'] = [{ wch: 30 }, { wch: 26 }]

  const categoryRows: (string | number)[][] = [
    [
      t('reports.category'),
      t('reports.rate'),
      t('reports.budget'),
      t('reports.actual'),
      t('reports.remaining'),
      t('reports.status'),
    ],
    ...summary.categories.map((item) => [
      t(CATEGORY_META[item.id].labelKey as TranslationKey),
      item.percentage / 100,
      item.budget,
      item.actual,
      item.remaining,
      statusLabel(language, item.status),
    ]),
    [
      t('common.total'),
      1,
      summary.totalBudget,
      summary.totalActual,
      summary.totalIncome - summary.totalActual,
      '',
    ],
  ]
  const categorySheet = XLSX.utils.aoa_to_sheet(categoryRows)
  categorySheet['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 }]

  const expenseRows: (string | number)[][] = [
    [
      t('common.date'),
      t('common.category'),
      t('common.subcategory'),
      t('common.description'),
      t('common.amount'),
      t('common.paymentMethod'),
    ],
    ...expenses.map((expense) => [
      expense.date,
      t(CATEGORY_META[expense.category].labelKey as TranslationKey),
      t(SUBCATEGORY_META[expense.subcategory].labelKey as TranslationKey),
      expense.description,
      expense.amount,
      t(PAYMENT_LABEL_KEYS[expense.paymentMethod] as TranslationKey),
    ]),
  ]
  const expenseSheet = XLSX.utils.aoa_to_sheet(expenseRows)
  expenseSheet['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 40 }, { wch: 14 }, { wch: 18 }]

  const history = getMonthlyHistory(profile, month)
  const historyRows: (string | number)[][] = [
    [
      t('reports.month'),
      t('common.income'),
      t('common.budget'),
      t('common.actual'),
      t('common.expenses'),
      t('common.savings'),
      t('reports.remaining'),
    ],
    ...history.map((point) => [
      formatMonth(point.month, language),
      point.income,
      point.budget,
      point.actual,
      point.spending,
      point.savings,
      point.remaining,
    ]),
  ]
  const historySheet = XLSX.utils.aoa_to_sheet(historyRows)
  historySheet['!cols'] = [{ wch: 18 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }]

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, summarySheet, language === 'ar' ? 'الملخص' : 'Résumé')
  XLSX.utils.book_append_sheet(workbook, categorySheet, language === 'ar' ? 'الفئات' : 'Catégories')
  XLSX.utils.book_append_sheet(workbook, expenseSheet, language === 'ar' ? 'المصاريف' : 'Dépenses')
  XLSX.utils.book_append_sheet(workbook, historySheet, language === 'ar' ? 'السجل' : 'Historique')
  XLSX.writeFile(workbook, `budget-${month}-${language}.xlsx`, { compression: true })
}

export async function exportBudgetPdf(
  profile: BudgetProfile,
  month: string,
  language: 'fr' | 'ar',
): Promise<void> {
  const html2canvas = (await import('html2canvas')).default
  const { jsPDF } = await import('jspdf')

  const style = document.createElement('style')
  style.textContent = REPORT_STYLES
  document.head.appendChild(style)

  const container = document.createElement('div')
  container.className = 'mb-report'
  container.dir = language === 'ar' ? 'rtl' : 'ltr'
  container.style.position = 'fixed'
  container.style.left = '-10000px'
  container.style.top = '0'
  container.style.zIndex = '-1'
  container.innerHTML = buildReportBody(profile, month, language)
  document.body.appendChild(container)

  try {
    await document.fonts.ready
    await new Promise((resolve) => window.setTimeout(resolve, 120))
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 900,
    })
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
    const pageWidth = 210
    const pageHeight = 297
    const imageWidth = pageWidth
    const imageHeight = (canvas.height * imageWidth) / canvas.width
    const imageData = canvas.toDataURL('image/jpeg', 0.94)

    let heightLeft = imageHeight
    let position = 0
    pdf.addImage(imageData, 'JPEG', 0, position, imageWidth, imageHeight, undefined, 'FAST')
    heightLeft -= pageHeight

    while (heightLeft > 0) {
      position -= pageHeight
      pdf.addPage()
      pdf.addImage(imageData, 'JPEG', 0, position, imageWidth, imageHeight, undefined, 'FAST')
      heightLeft -= pageHeight
    }

    pdf.save(`budget-${month}-${language}.pdf`)
  } finally {
    container.remove()
    style.remove()
  }
}

export function printBudgetReport(
  profile: BudgetProfile,
  month: string,
  language: 'fr' | 'ar',
): boolean {
  const printWindow = window.open('', '_blank', 'width=980,height=760')
  if (!printWindow) return false
  printWindow.document.open()
  printWindow.document.write(buildReportHtml(profile, month, language))
  printWindow.document.close()
  printWindow.focus()
  window.setTimeout(() => {
    printWindow.print()
  }, 500)
  return true
}

export function getReportFilename(profile: BudgetProfile, month: string, language: 'fr' | 'ar', ext: string): string {
  return `${sanitizeFilename(profile.name)}-${month}-${language}.${ext}`
}

export function getExpenseExportRows(expenses: Expense[]): (string | number)[][] {
  return expenses.map((expense) => [
    expense.date,
    expense.category,
    expense.subcategory,
    expense.description,
    expense.amount,
    expense.paymentMethod,
  ])
}

export function getAnnualSummary(profile: BudgetProfile, year: number): {
  months: number
  income: number
  spending: number
  savings: number
} {
  const points = getYearHistory(profile, year)
  return {
    months: points.filter((point) => point.actual > 0).length,
    income: points.reduce((sum, point) => sum + point.income, 0),
    spending: points.reduce((sum, point) => sum + point.spending, 0),
    savings: points.reduce((sum, point) => sum + point.savings, 0),
  }
}

export function formatReportNumber(value: number, language: 'fr' | 'ar'): string {
  return formatNumber(value, language)
}

export function categoryLabel(category: CategoryId, language: 'fr' | 'ar'): string {
  return tr(language, CATEGORY_META[category].labelKey as TranslationKey)
}

export function reportMonthLabel(month: string, language: 'fr' | 'ar'): string {
  return formatMonthShort(month, language)
}

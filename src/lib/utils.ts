import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Language } from '../types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function safeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''))
  return Number.isFinite(n) ? n : fallback
}

export function monthKey(date: Date | string = new Date()): string {
  const d = typeof date === 'string' ? new Date(`${date}T12:00:00`) : date
  if (Number.isNaN(d.getTime())) return monthKey(new Date())
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function currentMonthKey(): string {
  return monthKey(new Date())
}

export function monthFromKey(key: string): Date {
  const [year, month] = key.split('-').map(Number)
  return new Date(year || new Date().getFullYear(), (month || 1) - 1, 1)
}

export function addMonths(key: string, amount: number): string {
  const d = monthFromKey(key)
  d.setMonth(d.getMonth() + amount)
  return monthKey(d)
}

export function monthDateISO(key: string, day = 1): string {
  return `${key}-${String(clamp(day, 1, 28)).padStart(2, '0')}`
}

export function safeCurrency(currency: string): string {
  const code = (currency || 'MAD').toUpperCase()
  return /^[A-Z]{3}$/.test(code) ? code : 'MAD'
}

export function formatCurrency(amount: number, currency: string, language: Language, compact = false): string {
  const locale = language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA'
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: safeCurrency(currency),
      currencyDisplay: 'code',
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : Number.isInteger(amount) ? 0 : 2,
      minimumFractionDigits: 0,
      numberingSystem: 'latn',
    }).format(Number.isFinite(amount) ? amount : 0)
  } catch {
    return `${formatNumber(amount, language)} ${safeCurrency(currency)}`
  }
}

export function formatNumber(amount: number, language: Language, maximumFractionDigits = 2): string {
  const locale = language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA'
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits,
    minimumFractionDigits: 0,
    numberingSystem: 'latn',
  }).format(Number.isFinite(amount) ? amount : 0)
}

export function formatPercent(value: number, language: Language, digits = 0): string {
  return new Intl.NumberFormat(language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', {
    style: 'percent',
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
    numberingSystem: 'latn',
  }).format((Number.isFinite(value) ? value : 0) / 100)
}

export function formatDate(date: string, language: Language): string {
  const d = new Date(date.length === 10 ? `${date}T12:00:00` : date)
  if (Number.isNaN(d.getTime())) return date
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(d)
}

export function formatMonth(key: string, language: Language): string {
  const d = monthFromKey(key)
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    month: 'long',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(d)
}

export function formatMonthShort(key: string, language: Language): string {
  const d = monthFromKey(key)
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    month: 'short',
    numberingSystem: 'latn',
  }).format(d)
}

export function daysInMonth(key: string): number {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month, 0).getDate()
}

export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function isValidMonth(key: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(key)
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function downloadText(text: string, filename: string, type = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type }), filename)
}

export function pct(actual: number, budget: number): number {
  if (budget <= 0) return actual > 0 ? 100 : 0
  return (actual / budget) * 100
}

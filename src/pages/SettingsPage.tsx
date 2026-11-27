import { useRef, useState } from 'react'
import {
  Archive,
  CalendarCheck,
  Check,
  Cloud,
  Database,
  Download,
  FileJson,
  Globe2,
  HardDrive,
  Info,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  WalletCards,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Dialog } from '../components/ui/Dialog'
import { cn, formatDate, formatMonth } from '../lib/utils'

interface SettingsPageProps {
  onEditProfile: () => void
}

export function SettingsPage({ onEditProfile }: SettingsPageProps) {
  const {
    state,
    activeProfile,
    language,
    setLanguage,
    t,
    formatMoney,
    exportBackup,
    importState,
    loadDemo,
    clearAllData,
    closeMonth,
    toast,
  } = useApp()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [demoOpen, setDemoOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const [closeOpen, setCloseOpen] = useState(false)

  const archives = activeProfile
    ? [...activeProfile.archives].sort((a, b) => b.month.localeCompare(a.month))
    : []

  async function handleImportFile(file: File | undefined) {
    if (!file) return
    try {
      const text = await file.text()
      importState(text)
      toast(t('settings.importSuccess'))
    } catch {
      toast(t('settings.importError'), 'error')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleCloseMonth() {
    const closed = closeMonth(state.selectedMonth)
    setCloseOpen(false)
    toast(closed ? t('settings.archived') : t('toast.monthClosed'), closed ? 'success' : 'warning')
  }

  function handleDemo() {
    loadDemo()
    setDemoOpen(false)
    toast(t('settings.demoLoaded'))
  }

  function handleClear() {
    clearAllData()
    setClearOpen(false)
    toast(t('settings.cleared'), 'warning')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatMonth(state.selectedMonth, language)}
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <Globe2 className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>{t('settings.languageTitle')}</CardTitle>
                <CardDescription>{t('settings.languageHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  { code: 'fr' as const, label: 'settings.french', sample: 'Bonjour · 10 000 MAD' },
                  { code: 'ar' as const, label: 'settings.arabic', sample: 'مرحبًا · 10 000 MAD' },
                ]
              ).map((option) => {
                const selected = language === option.code
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => {
                      setLanguage(option.code)
                      toast(t('settings.languageSaved'))
                    }}
                    className={cn(
                      'rounded-2xl border p-4 text-start transition-colors',
                      selected
                        ? 'border-pine-500 bg-pine-50/70 ring-2 ring-pine-500/20'
                        : 'border-navy-200 bg-white hover:border-navy-300 hover:bg-navy-50/60',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-navy-900">{t(option.label as never)}</span>
                      {selected && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-pine-500 text-navy-950">
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        'mt-2 text-[11px] text-navy-500',
                        option.code === 'ar' && 'text-end',
                      )}
                      dir={option.code === 'ar' ? 'rtl' : 'ltr'}
                    >
                      {option.sample}
                    </p>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <WalletCards className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>{t('settings.currentProfile')}</CardTitle>
                <CardDescription>{t('settings.currencyHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {activeProfile ? (
              <>
                <div className="rounded-2xl bg-navy-950 p-4 text-white">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">{activeProfile.name}</p>
                      <p className="mt-0.5 text-[10px] text-navy-300">
                        {formatDate(activeProfile.createdAt.slice(0, 10), language)}
                      </p>
                    </div>
                    <Badge className="border-pine-400/20 bg-pine-400/10 text-pine-300">
                      {activeProfile.settings.currency}
                    </Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-white/5 p-2.5">
                      <p className="text-[9px] font-medium text-navy-300">{t('dashboard.salary')}</p>
                      <p className="num mt-0.5 text-xs font-extrabold">
                        {formatMoney(activeProfile.settings.salary)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/5 p-2.5">
                      <p className="text-[9px] font-medium text-navy-300">{t('common.otherIncome')}</p>
                      <p className="num mt-0.5 text-xs font-extrabold">
                        {formatMoney(activeProfile.settings.otherIncome)}
                      </p>
                    </div>
                  </div>
                </div>
                <Button variant="secondary" className="mt-3 w-full" onClick={onEditProfile}>
                  <Pencil className="h-4 w-4" />
                  {t('settings.editProfile')}
                </Button>
              </>
            ) : (
              <p className="rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-500">{t('profiles.empty')}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <Database className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>{t('settings.dataTitle')}</CardTitle>
                <CardDescription>{t('settings.dataHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-2 rounded-xl bg-pine-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-pine-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              {t('settings.backupHint')}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                variant="secondary"
                onClick={() => {
                  exportBackup()
                  toast(t('settings.exportSuccess'))
                }}
              >
                <Download className="h-4 w-4" />
                {t('settings.exportJson')}
              </Button>
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4" />
                {t('settings.importJson')}
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void handleImportFile(event.target.files?.[0])}
            />
            <div className="flex items-center gap-2 rounded-xl bg-navy-50 px-3 py-2 text-[11px] text-navy-500">
              <FileJson className="h-4 w-4 shrink-0 text-navy-400" />
              {t('settings.exportData')}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <CalendarCheck className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>{t('settings.monthlyTitle')}</CardTitle>
                <CardDescription>{t('settings.monthlyHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-2 rounded-xl bg-navy-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-navy-400">{t('common.month')}</p>
                <p className="text-sm font-extrabold text-navy-900">
                  {formatMonth(state.selectedMonth, language)}
                </p>
              </div>
              <Button
                variant="success"
                size="sm"
                onClick={() => setCloseOpen(true)}
                disabled={!activeProfile}
              >
                <Archive className="h-3.5 w-3.5" />
                {t('settings.closeMonth')}
              </Button>
            </div>

            <p className="mt-4 text-[10px] font-bold uppercase tracking-wide text-navy-400">
              {t('settings.closedMonths')}
            </p>
            {archives.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-navy-200 px-3 py-4 text-center text-[11px] text-navy-400">
                {t('settings.noArchives')}
              </p>
            ) : (
              <div className="mt-2 space-y-1.5">
                {archives.slice(0, 6).map((archive) => (
                  <div
                    key={archive.id}
                    className="flex items-center gap-3 rounded-xl border border-navy-100 px-3 py-2"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-500">
                      <Archive className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-navy-900">
                        {formatMonth(archive.month, language)}
                      </p>
                      <p className="text-[9px] text-navy-400">
                        {t('dashboard.totalExpenses')} · {formatMoney(archive.expenses)}
                      </p>
                    </div>
                    <span className="num text-[11px] font-bold text-pine-700">
                      {formatMoney(archive.savings)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-[#9a6a15]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>{t('settings.demoTitle')}</CardTitle>
                <CardDescription>{t('settings.demoHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button variant="gold" className="w-full" onClick={() => setDemoOpen(true)}>
              <RotateCcw className="h-4 w-4" />
              {t('settings.resetDemo')}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <Cloud className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>{t('settings.cloudTitle')}</CardTitle>
                <CardDescription>{t('settings.cloudHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-2 rounded-xl bg-navy-50 px-3 py-2.5 text-[11px] leading-relaxed text-navy-600">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
              {t('settings.storageHint')}
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-pine-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-pine-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              {t('settings.privacyText')}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral/10 text-coral">
              <Trash2 className="h-4 w-4" />
            </span>
            <div>
              <CardTitle>{t('settings.dangerZone')}</CardTitle>
              <CardDescription>{t('settings.clearHint')}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] leading-relaxed text-navy-500">{t('common.irreversible')}</p>
          <Button variant="danger" onClick={() => setClearOpen(true)}>
            <Trash2 className="h-4 w-4" />
            {t('settings.clearData')}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
            <div>
              <p className="text-xs font-bold text-navy-900">{t('settings.aboutTitle')}</p>
              <p className="mt-0.5 max-w-2xl text-[11px] leading-relaxed text-navy-500">
                {t('settings.aboutText')}
              </p>
            </div>
          </div>
          <Badge variant="outline">{t('settings.version')} 1.0.0</Badge>
        </CardContent>
      </Card>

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
            <span className="font-extrabold text-navy-900">{formatMonth(state.selectedMonth, language)}</span>
          </div>
          {activeProfile && (
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="font-medium text-navy-500">{t('dashboard.totalExpenses')}</span>
              <span className="num font-extrabold text-navy-900">
                {formatMoney(activeProfile.expenses
                  .filter((expense) => expense.date.startsWith(state.selectedMonth))
                  .reduce((sum, expense) => sum + expense.amount, 0))}
              </span>
            </div>
          )}
        </div>
      </Dialog>

      <Dialog
        open={demoOpen}
        onOpenChange={setDemoOpen}
        title={t('settings.resetDemo')}
        description={t('settings.resetDemoConfirm')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDemoOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="gold" onClick={handleDemo}>
              <Sparkles className="h-4 w-4" />
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <div className="rounded-xl bg-gold/10 px-4 py-3 text-xs font-medium text-[#8c6114]">
          {t('settings.demoHint')}
        </div>
      </Dialog>

      <Dialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title={t('settings.clearConfirm')}
        description={t('settings.clearHint')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={handleClear}>
              <Trash2 className="h-4 w-4" />
              {t('settings.clearData')}
            </Button>
          </>
        }
      >
        <div className="rounded-xl bg-coral/10 px-4 py-3 text-xs font-semibold text-[#b8463b]">
          {t('common.irreversible')}
        </div>
      </Dialog>
    </div>
  )
}

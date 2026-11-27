import { CalendarDays, ChevronLeft, ChevronRight, Globe2, Menu, Plus, UserRound } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'
import { cn, formatMonth, isValidMonth, monthKey } from '../../lib/utils'

interface TopbarProps {
  onOpenMenu: () => void
  onOpenLanding: () => void
}

function MonthNavigator() {
  const { state, setMonth, language, t } = useApp()
  const PrevIcon = language === 'ar' ? ChevronRight : ChevronLeft
  const NextIcon = language === 'ar' ? ChevronLeft : ChevronRight

  function shift(delta: number) {
    const [year, month] = state.selectedMonth.split('-').map(Number)
    const date = new Date(year, month - 1 + delta, 1)
    setMonth(monthKey(date))
  }

  return (
    <div className="flex h-10 items-center rounded-xl border border-navy-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => shift(-1)}
        className="flex h-full w-9 items-center justify-center rounded-s-xl text-navy-400 transition-colors hover:bg-navy-50 hover:text-navy-800"
        aria-label={t('aria.previousMonth')}
      >
        <PrevIcon className="h-4 w-4" />
      </button>
      <label className="relative flex h-full min-w-[8.5rem] cursor-pointer items-center justify-center gap-1.5 border-x border-navy-100 px-2 text-xs font-bold text-navy-800">
        <CalendarDays className="h-3.5 w-3.5 text-navy-400" />
        <span className="truncate">{formatMonth(state.selectedMonth, language)}</span>
        <input
          type="month"
          value={state.selectedMonth}
          onChange={(event) => {
            if (isValidMonth(event.target.value)) setMonth(event.target.value)
          }}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label={t('aria.monthSelector')}
        />
      </label>
      <button
        type="button"
        onClick={() => shift(1)}
        className="flex h-full w-9 items-center justify-center rounded-e-xl text-navy-400 transition-colors hover:bg-navy-50 hover:text-navy-800"
        aria-label={t('aria.nextMonth')}
      >
        <NextIcon className="h-4 w-4" />
      </button>
    </div>
  )
}

function LanguageToggle() {
  const { language, setLanguage, t } = useApp()
  return (
    <div
      className="flex h-10 items-center rounded-xl border border-navy-200 bg-white p-1 shadow-sm"
      role="group"
      aria-label={t('aria.language')}
    >
      <Globe2 className="mx-1 h-3.5 w-3.5 text-navy-400" />
      <button
        type="button"
        onClick={() => setLanguage('fr')}
        aria-pressed={language === 'fr'}
        className={cn(
          'h-8 rounded-lg px-2 text-[11px] font-extrabold transition-colors',
          language === 'fr' ? 'bg-navy-900 text-white' : 'text-navy-500 hover:bg-navy-50',
        )}
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => setLanguage('ar')}
        aria-pressed={language === 'ar'}
        className={cn(
          'h-8 rounded-lg px-2 text-[11px] font-extrabold transition-colors',
          language === 'ar' ? 'bg-navy-900 text-white' : 'text-navy-500 hover:bg-navy-50',
        )}
      >
        ع
      </button>
    </div>
  )
}

function ProfileSwitcher() {
  const { state, activeProfile, setActiveProfile, t } = useApp()
  if (!activeProfile || state.profiles.length === 0) return null
  return (
    <div className="relative hidden items-center sm:flex">
      <UserRound className="pointer-events-none absolute start-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-navy-400" />
      <Select
        value={activeProfile.id}
        onChange={(event) => setActiveProfile(event.target.value)}
        aria-label={t('aria.profileSelector')}
        className="h-10 w-44 ps-9 text-xs font-semibold"
      >
        {state.profiles.map((profile) => (
          <option key={profile.id} value={profile.id}>
            {profile.name}
          </option>
        ))}
      </Select>
    </div>
  )
}

export function Topbar({ onOpenMenu, onOpenLanding }: TopbarProps) {
  const { t, openExpenseDialog } = useApp()
  return (
    <header className="sticky top-0 z-30 border-b border-navy-100/80 bg-white/85 backdrop-blur-xl">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenMenu}
            className="lg:hidden"
            aria-label={t('nav.openMenu')}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <button
            type="button"
            onClick={onOpenLanding}
            className="flex items-center gap-2 lg:hidden"
            aria-label={t('nav.home')}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-pine-300">
              <span className="text-xs font-extrabold">MB</span>
            </span>
            <span className="hidden text-sm font-extrabold text-navy-900 min-[400px]:inline">
              {t('app.name')}
            </span>
          </button>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <MonthNavigator />
          <ProfileSwitcher />
          <LanguageToggle />
          <Button
            variant="success"
            size="md"
            onClick={() => openExpenseDialog()}
            className="hidden sm:inline-flex"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
            <span className="hidden md:inline">{t('nav.newExpense')}</span>
          </Button>
          <Button
            variant="success"
            size="icon"
            onClick={() => openExpenseDialog()}
            className="sm:hidden"
            aria-label={t('aria.addExpense')}
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
          </Button>
        </div>
      </div>
    </header>
  )
}

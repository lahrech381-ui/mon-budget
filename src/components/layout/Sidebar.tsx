import {
  FileBarChart,
  FlaskConical,
  LayoutDashboard,
  Plus,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Logo } from '../Logo'
import { Button } from '../ui/Button'
import { Progress } from '../ui/Progress'
import { cn } from '../../lib/utils'
import { computeBudgetSummary } from '../../lib/calculations'
import type { PageId } from '../../types'

const NAV_ITEMS: { page: PageId; labelKey: string; icon: LucideIcon }[] = [
  { page: 'dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { page: 'expenses', labelKey: 'nav.expenses', icon: ReceiptText },
  { page: 'budget', labelKey: 'nav.budget', icon: SlidersHorizontal },
  { page: 'reports', labelKey: 'nav.reports', icon: FileBarChart },
  { page: 'simulator', labelKey: 'nav.simulator', icon: FlaskConical },
  { page: 'profiles', labelKey: 'nav.profiles', icon: Users },
]

interface SidebarContentProps {
  onNavigate: () => void
  onOpenLanding: () => void
  onClose?: () => void
}

export function SidebarContent({ onNavigate, onOpenLanding, onClose }: SidebarContentProps) {
  const {
    page,
    setPage,
    t,
    activeProfile,
    state,
    openExpenseDialog,
    formatMoney,
  } = useApp()

  const summary = activeProfile ? computeBudgetSummary(activeProfile, state.selectedMonth) : null
  const consumption = summary
    ? Math.min(100, summary.totalIncome > 0 ? (summary.totalActual / summary.totalIncome) * 100 : 0)
    : 0

  function navigate(next: PageId) {
    setPage(next)
    onNavigate()
  }

  return (
    <div className="flex h-full flex-col bg-navy-950 text-white">
      <div className="flex items-center justify-between px-5 pb-5 pt-6">
        <Logo
          variant="dark"
          onClick={() => {
            onOpenLanding()
            onNavigate()
          }}
        />
        {onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            className="text-navy-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label={t('common.close')}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="px-4">
        <Button
          variant="success"
          className="w-full justify-start bg-pine-500 text-navy-950 hover:bg-pine-400"
          onClick={() => {
            openExpenseDialog()
            onNavigate()
          }}
        >
          <Plus className="h-4 w-4" strokeWidth={3} />
          {t('nav.newExpense')}
        </Button>
      </div>

      <nav className="mt-6 flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label={t('nav.mainMenu')}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = page === item.page
          return (
            <button
              key={item.page}
              type="button"
              onClick={() => navigate(item.page)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm font-semibold transition-all',
                active
                  ? 'bg-white/10 text-white shadow-inner ring-1 ring-white/10'
                  : 'text-navy-300 hover:bg-white/5 hover:text-white',
              )}
            >
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                  active ? 'bg-pine-500 text-navy-950' : 'bg-white/5 text-navy-300 group-hover:text-white',
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex-1">{t(item.labelKey as never)}</span>
              {active && <span className="h-1.5 w-1.5 rounded-full bg-pine-400" />}
            </button>
          )
        })}
      </nav>

      <div className="mx-4 mb-4 rounded-2xl border border-white/10 bg-white/[0.045] p-4">
        <div className="flex items-center gap-2 text-pine-300">
          <Sparkles className="h-4 w-4" />
          <p className="text-xs font-bold">{t('dashboard.assistant')}</p>
        </div>
        {summary ? (
          <>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-medium text-navy-300">{t('dashboard.consumption')}</span>
              <span className="num text-sm font-extrabold text-white">{Math.round(consumption)}%</span>
            </div>
            <Progress
              value={consumption}
              className="mt-2 h-1.5 bg-white/10"
              status={consumption >= 100 ? 'exceeded' : consumption >= 80 ? 'warning' : 'ok'}
            />
            <p className="mt-3 text-[11px] leading-relaxed text-navy-300">
              {t('dashboard.left', { amount: formatMoney(summary.remaining) })}
            </p>
          </>
        ) : (
          <p className="mt-2 text-[11px] leading-relaxed text-navy-300">{t('assistant.noData')}</p>
        )}
      </div>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => navigate('settings')}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm font-semibold transition-colors',
            page === 'settings' ? 'bg-white/10 text-white' : 'text-navy-300 hover:bg-white/5 hover:text-white',
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
            <Settings className="h-4 w-4" />
          </span>
          {t('nav.settings')}
        </button>
        <p className="mt-2 px-3 text-[10px] font-medium text-navy-500">
          {t('landing.stats.local')} · v1.0
        </p>
      </div>
    </div>
  )
}

export function Sidebar({ onOpenLanding }: { onOpenLanding: () => void }) {
  return (
    <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 shadow-2xl lg:block" aria-label="Navigation">
      <div className="absolute inset-0 bg-grid opacity-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-navy-950 via-navy-950 to-[#071523]" />
      <div className="relative h-full">
        <SidebarContent onNavigate={() => undefined} onOpenLanding={onOpenLanding} />
      </div>
    </aside>
  )
}

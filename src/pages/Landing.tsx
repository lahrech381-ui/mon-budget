import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Globe2,
  HeartHandshake,
  Home,
  Languages,
  LineChart,
  Lock,
  PiggyBank,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  WalletCards,
  BusFront,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button } from '../components/ui/Button'
import { cn } from '../lib/utils'

interface LandingProps {
  onStart: () => void
  onOpenApp: () => void
}

export function Landing({ onStart, onOpenApp }: LandingProps) {
  const { t, language, setLanguage, state, loadDemo, toast } = useApp()
  const hasProfiles = state.profiles.length > 0

  const features = [
    { icon: SlidersIcon, title: t('landing.f1.title'), text: t('landing.f1.text'), tone: 'bg-pine-50 text-pine-700' },
    { icon: Languages, title: t('landing.f2.title'), text: t('landing.f2.text'), tone: 'bg-navy-50 text-navy-700' },
    { icon: Sparkles, title: t('landing.f3.title'), text: t('landing.f3.text'), tone: 'bg-gold/15 text-[#9a6a15]' },
    { icon: Lock, title: t('landing.f4.title'), text: t('landing.f4.text'), tone: 'bg-coral/10 text-coral' },
  ]

  const steps = [
    t('landing.how.1'),
    t('landing.how.2'),
    t('landing.how.3'),
    t('landing.how.4'),
  ]

  function startDemo() {
    loadDemo()
    toast(t('toast.demoLoaded'))
    onOpenApp()
  }

  return (
    <div className="min-h-dvh bg-[#f8faf9]">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pine-500 text-navy-950 shadow-lg shadow-pine-500/20">
              <WalletCards className="h-5 w-5" strokeWidth={2.3} />
            </span>
            <div className="leading-none">
              <p className="text-base font-extrabold text-white">{t('app.name')}</p>
              <p className="mt-1 text-[10px] font-semibold text-navy-300">{t('app.tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden rounded-xl border border-white/15 bg-white/5 p-1 backdrop-blur sm:flex">
              <button
                type="button"
                onClick={() => setLanguage('fr')}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-colors',
                  language === 'fr' ? 'bg-white text-navy-900' : 'text-white/70 hover:text-white',
                )}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-colors',
                  language === 'ar' ? 'bg-white text-navy-900' : 'text-white/70 hover:text-white',
                )}
              >
                العربية
              </button>
            </div>
            {hasProfiles ? (
              <Button
                variant="gold"
                size="sm"
                onClick={onOpenApp}
                className="bg-white text-navy-900 hover:bg-pine-50"
              >
                {t('landing.continue')}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Button>
            ) : (
              <Button variant="gold" size="sm" onClick={onStart} className="bg-white text-navy-900 hover:bg-pine-50">
                {t('landing.start')}
              </Button>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-navy-950 pb-24 pt-28 text-white sm:pb-28 sm:pt-36">
        <div className="hero-glow absolute inset-0" />
        <div className="bg-grid absolute inset-0 opacity-50" />
        <div className="absolute -end-24 top-24 h-80 w-80 rounded-full bg-pine-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-pine-400/20 bg-pine-400/10 px-3 py-1.5 text-[11px] font-bold text-pine-300">
              <Sparkles className="h-3.5 w-3.5" />
              {t('landing.badge')}
            </span>
            <h1 className="mt-6 max-w-xl text-balance text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              {t('landing.title')}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-navy-200 sm:text-lg">
              {t('landing.subtitle')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                size="xl"
                variant="success"
                onClick={hasProfiles ? onOpenApp : onStart}
                className="bg-pine-500 text-navy-950 hover:bg-pine-400"
              >
                {hasProfiles ? t('landing.continue') : t('landing.start')}
                <ArrowRight className="h-5 w-5 rtl:rotate-180" />
              </Button>
              <Button
                size="xl"
                variant="secondary"
                onClick={startDemo}
                className="border-white/20 bg-white/5 text-white hover:border-white/30 hover:bg-white/10"
              >
                <Play className="h-4 w-4 fill-current" />
                {t('landing.demo')}
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-navy-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-pine-400" />
                {t('landing.noAccount')}
              </span>
              {hasProfiles && (
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-pine-400" />
                  {t('landing.existing')}
                </span>
              )}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg animate-fade-up lg:mx-0">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-pine-400/20 to-transparent blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-white p-3 shadow-float">
              <div className="rounded-[1.35rem] bg-[#f7faf9] p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-navy-400">
                      {t('dashboard.salary')}
                    </p>
                    <p className="num mt-1 text-2xl font-extrabold text-navy-900">10 000 MAD</p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-pine-300">
                    <WalletCards className="h-5 w-5" />
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    { label: t('category.housing'), value: '5 000', color: '#0b1f33', pct: '50%' },
                    { label: t('category.transport'), value: '1 500', color: '#059670', pct: '15%' },
                    { label: t('category.leisure'), value: '1 000', color: '#e5b45b', pct: '10%' },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-navy-100/70">
                      <span className="block h-1.5 w-6 rounded-full" style={{ backgroundColor: item.color }} />
                      <p className="mt-2 text-[9px] font-semibold text-navy-400">{item.label}</p>
                      <p className="num mt-0.5 text-xs font-extrabold text-navy-900">{item.value}</p>
                      <p className="text-[9px] font-medium text-navy-400">{item.pct}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-navy-100/70">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-navy-700">{t('dashboard.budgetVsActual')}</p>
                    <span className="rounded-full bg-pine-50 px-2 py-0.5 text-[9px] font-bold text-pine-700">
                      93%
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {[
                      { label: t('category.housing'), budget: 88, actual: 84, color: 'bg-navy-900' },
                      { label: t('category.transport'), budget: 70, actual: 46, color: 'bg-pine-500' },
                      { label: t('category.leisure'), budget: 60, actual: 76, color: 'bg-gold' },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="mb-1 flex items-center justify-between text-[9px] font-semibold text-navy-500">
                          <span>{item.label}</span>
                          <span className="num">{item.actual}%</span>
                        </div>
                        <div className="relative h-2 rounded-full bg-navy-100">
                          <div className="absolute inset-y-0 start-0 rounded-full bg-navy-200" style={{ width: `${item.budget}%` }} />
                          <div
                            className={cn('absolute inset-y-0 start-0 rounded-full', item.color)}
                            style={{ width: `${item.actual}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3 rounded-xl bg-navy-900 p-3 text-white">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-500/20 text-pine-300">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold text-pine-300">{t('dashboard.assistant')}</p>
                    <p className="truncate text-[9px] text-navy-200">{t('assistant.allGoodHint')}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-navy-400 rtl:rotate-180" />
                </div>
              </div>
            </div>
            <div className="absolute -bottom-6 -start-4 hidden rounded-2xl bg-white p-3 shadow-float ring-1 ring-navy-100 sm:block">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-50 text-pine-600">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[9px] font-semibold text-navy-400">{t('dashboard.annualSavings')}</p>
                  <p className="num text-xs font-extrabold text-navy-900">24 000 MAD</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mx-auto mt-16 flex max-w-7xl flex-wrap items-center gap-3 px-4 sm:px-6 lg:px-8">
          {[t('landing.stats.categories'), t('landing.stats.bilingual'), t('landing.stats.local')].map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold text-navy-200"
            >
              <Check className="h-3.5 w-3.5 text-pine-400" />
              {item}
            </span>
          ))}
        </div>
      </section>

      <section className="relative -mt-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card transition-transform hover:-translate-y-1"
              >
                <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl', feature.tone)}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-navy-900">{feature.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-navy-500">{feature.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-[.9fr_1.1fr]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-pine-600">{t('landing.how.title')}</p>
            <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              {t('landing.title')}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-navy-500">{t('landing.subtitle')}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { icon: Home, label: t('category.housing') },
                { icon: BusFront, label: t('category.transport') },
                { icon: Sparkles, label: t('category.leisure') },
                { icon: PiggyBank, label: t('category.savings') },
                { icon: HeartHandshake, label: t('category.donation') },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-navy-600 ring-1 ring-navy-100"
                  >
                    <Icon className="h-3.5 w-3.5 text-pine-600" />
                    {item.label}
                  </span>
                )
              })}
            </div>
          </div>
          <div className="space-y-3">
            {steps.map((step, index) => (
              <div
                key={step}
                className="flex items-center gap-4 rounded-2xl border border-navy-100 bg-white p-4 shadow-card"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-extrabold text-pine-300">
                  {index + 1}
                </span>
                <p className="text-sm font-bold text-navy-800">{step}</p>
                <Check className="ms-auto h-4 w-4 text-pine-500" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-navy-950 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pine-500/15 text-pine-300">
            <LineChart className="h-6 w-6" />
          </span>
          <h2 className="mt-5 text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t('landing.title')}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-navy-300">{t('landing.subtitle')}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              variant="success"
              onClick={hasProfiles ? onOpenApp : onStart}
              className="bg-pine-500 text-navy-950 hover:bg-pine-400"
            >
              {hasProfiles ? t('landing.continue') : t('landing.start')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={startDemo}
              className="border-white/20 bg-transparent text-white hover:bg-white/10"
            >
              <Play className="h-4 w-4 fill-current" />
              {t('landing.demo')}
            </Button>
          </div>
        </div>
      </section>

      <footer className="bg-navy-950 px-4 pb-8 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-center sm:flex-row sm:text-start">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine-500 text-navy-950">
              <WalletCards className="h-4 w-4" />
            </span>
            <span className="text-sm font-extrabold text-white">{t('app.name')}</span>
          </div>
          <p className="text-[11px] text-navy-400">{t('landing.footer')}</p>
          <div className="flex items-center gap-2 text-[11px] text-navy-400">
            <Globe2 className="h-3.5 w-3.5" />
            FR / AR
            <span className="mx-1 text-navy-600">·</span>
            <BarChart3 className="h-3.5 w-3.5" />
            v1.0
          </div>
        </div>
      </footer>
    </div>
  )
}

function SlidersIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
      <circle cx="9" cy="6" r="2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="2" fill="currentColor" stroke="none" />
      <circle cx="7" cy="18" r="2" fill="currentColor" stroke="none" />
    </svg>
  )
}

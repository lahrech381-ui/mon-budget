import { useMemo, useState } from 'react'
import {
  Archive,
  Bike,
  Building2,
  CalendarDays,
  Car,
  Check,
  Copy,
  Home,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
  UserRound,
  Users,
  WalletCards,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageHeader } from '../components/PageHeader'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Dialog } from '../components/ui/Dialog'
import { Input } from '../components/ui/Input'
import { Label } from '../components/ui/Label'
import { EmptyState } from '../components/EmptyState'
import { computeBudgetSummary } from '../lib/calculations'
import { cn, formatDate, formatMonth } from '../lib/utils'
import type { BudgetProfile } from '../types'

interface ProfilesPageProps {
  onCreate: () => void
  onEdit: (id: string) => void
}

function housingLabel(profile: BudgetProfile): string {
  if (profile.settings.housingStatus === 'tenant') return 'profiles.tenant'
  return profile.settings.mortgageStatus === 'with_mortgage'
    ? 'onboarding.ownerWithMortgage'
    : 'onboarding.ownerWithoutMortgage'
}

export function ProfilesPage({ onCreate, onEdit }: ProfilesPageProps) {
  const {
    state,
    activeProfile,
    t,
    language,
    formatMoney,
    setActiveProfile,
    duplicateProfile,
    updateProfileName,
    deleteProfile,
    toast,
  } = useApp()
  const [renameTarget, setRenameTarget] = useState<BudgetProfile | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<BudgetProfile | null>(null)

  const totals = useMemo(() => {
    return state.profiles.reduce(
      (acc, profile) => {
        acc.expenses += profile.expenses.length
        acc.archives += profile.archives.length
        return acc
      },
      { expenses: 0, archives: 0 },
    )
  }, [state.profiles])

  function openRename(profile: BudgetProfile) {
    setRenameTarget(profile)
    setRenameValue(profile.name)
  }

  function submitRename() {
    if (!renameTarget) return
    const name = renameValue.trim()
    if (!name) return
    updateProfileName(renameTarget.id, name)
    setRenameTarget(null)
    toast(t('profiles.renamed'))
  }

  function handleDuplicate(profile: BudgetProfile) {
    duplicateProfile(profile.id)
    toast(t('profiles.duplicated'))
  }

  function handleDelete() {
    if (!deleteTarget) return
    if (state.profiles.length <= 1) {
      toast(t('profiles.cannotDeleteLast'), 'warning')
      setDeleteTarget(null)
      return
    }
    const deleted = deleteProfile(deleteTarget.id)
    setDeleteTarget(null)
    toast(deleted ? t('profiles.deleted') : t('profiles.cannotDeleteLast'), deleted ? 'success' : 'warning')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatMonth(state.selectedMonth, language)}
        title={t('profiles.title')}
        subtitle={t('profiles.subtitle')}
        actions={
          <Button variant="success" onClick={onCreate}>
            <Plus className="h-4 w-4" strokeWidth={3} />
            {t('profiles.create')}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-navy-400">
            <Users className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('profiles.totalProfiles')}</p>
          </div>
          <p className="num mt-2 text-xl font-extrabold text-navy-900">{state.profiles.length}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-navy-400">
            <ReceiptText className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('profiles.totalExpenses')}</p>
          </div>
          <p className="num mt-2 text-xl font-extrabold text-navy-900">{totals.expenses}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-navy-400">
            <Archive className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('profiles.archivedMonths')}</p>
          </div>
          <p className="num mt-2 text-xl font-extrabold text-navy-900">{totals.archives}</p>
        </Card>
        <Card className="border-0 bg-navy-950 p-4 text-white">
          <div className="flex items-center gap-2 text-pine-300">
            <CalendarDays className="h-4 w-4" />
            <p className="text-[10px] font-bold uppercase tracking-wide">{t('profiles.currentMonth')}</p>
          </div>
          <p className="mt-2 text-sm font-extrabold">{formatMonth(state.selectedMonth, language)}</p>
        </Card>
      </div>

      {state.profiles.length === 0 ? (
        <Card>
          <EmptyState
            icon={UserRound}
            title={t('profiles.empty')}
            description={t('empty.noProfile.text')}
            action={
              <Button variant="success" onClick={onCreate}>
                <Plus className="h-4 w-4" />
                {t('profiles.newProfile')}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {state.profiles.map((profile) => {
            const active = activeProfile?.id === profile.id
            const summary = computeBudgetSummary(profile, state.selectedMonth)
            const transportKey =
              profile.settings.transportStatus === 'motorized' ? 'profiles.motorized' : 'profiles.nonMotorized'
            const monthExpenses = profile.expenses.filter((expense) =>
              expense.date.startsWith(state.selectedMonth),
            ).length

            return (
              <Card
                key={profile.id}
                className={cn(
                  'relative overflow-hidden transition-shadow hover:shadow-float',
                  active && 'ring-2 ring-pine-500/70',
                )}
              >
                {active && <span className="absolute inset-x-0 top-0 h-1 bg-pine-500" />}
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
                        active ? 'bg-pine-500 text-navy-950' : 'bg-navy-50 text-navy-600',
                      )}
                    >
                      <WalletCards className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-extrabold text-navy-900">{profile.name}</h3>
                        {active && (
                          <Badge variant="success" className="gap-1">
                            <Check className="h-3 w-3" strokeWidth={3} />
                            {t('profiles.active')}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-navy-400">
                        {t('profiles.createdOn', {
                          date: formatDate(profile.createdAt.slice(0, 10), language),
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-navy-50/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-navy-500">{t('dashboard.salary')}</span>
                      <span className="num text-sm font-extrabold text-navy-900">
                        {formatMoney(summary.salary)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-navy-500">{t('profiles.expensesThisMonth')}</span>
                      <span className="num text-xs font-bold text-navy-800">
                        {formatMoney(summary.spending)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-navy-500">{t('dashboard.totalSavings')}</span>
                      <span className="num text-xs font-bold text-pine-700">{formatMoney(summary.savings)}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="gap-1">
                      {profile.settings.housingStatus === 'tenant' ? (
                        <Home className="h-3 w-3" />
                      ) : (
                        <Building2 className="h-3 w-3" />
                      )}
                      {t(housingLabel(profile) as never)}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      {profile.settings.transportStatus === 'motorized' ? (
                        <Car className="h-3 w-3" />
                      ) : (
                        <Bike className="h-3 w-3" />
                      )}
                      {t(transportKey as never)}
                    </Badge>
                    <Badge variant="outline">
                      {t('profiles.expenseCount', { count: monthExpenses })}
                    </Badge>
                    <Badge variant="outline">
                      {t('profiles.archivedMonths')} · {profile.archives.length}
                    </Badge>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy-100 pt-4">
                    {!active && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => {
                          setActiveProfile(profile.id)
                          toast(t('toast.profileActivated'))
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {t('profiles.activate')}
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={() => onEdit(profile.id)}>
                      <Pencil className="h-3.5 w-3.5" />
                      {t('common.edit')}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openRename(profile)}>
                      <Pencil className="h-3.5 w-3.5" />
                      {t('common.rename')}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDuplicate(profile)}>
                      <Copy className="h-3.5 w-3.5" />
                      {t('profiles.duplicate')}
                    </Button>
                    <Button
                      variant="danger-ghost"
                      size="icon-sm"
                      className="ms-auto"
                      onClick={() => setDeleteTarget(profile)}
                      aria-label={t('common.delete')}
                      disabled={state.profiles.length <= 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}

          <button
            type="button"
            onClick={onCreate}
            className="group flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-navy-200 bg-white/50 p-6 text-center transition-colors hover:border-pine-400 hover:bg-pine-50/40"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-500 transition-colors group-hover:bg-pine-500 group-hover:text-navy-950">
              <Plus className="h-5 w-5" strokeWidth={3} />
            </span>
            <span className="text-sm font-extrabold text-navy-900">{t('profiles.newProfile')}</span>
            <span className="max-w-[14rem] text-[11px] leading-relaxed text-navy-400">
              {t('profiles.newProfileHint')}
            </span>
          </button>
        </div>
      )}

      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null)
        }}
        title={t('profiles.renameTitle')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenameTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="success" onClick={submitRename} disabled={!renameValue.trim()}>
              <Check className="h-4 w-4" />
              {t('common.save')}
            </Button>
          </>
        }
      >
        <Label htmlFor="rename-profile">{t('profiles.name')}</Label>
        <Input
          id="rename-profile"
          value={renameValue}
          maxLength={80}
          onChange={(event) => setRenameValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submitRename()
          }}
          autoFocus
        />
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={t('profiles.deleteTitle')}
        description={t('profiles.deleteMessage')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              {t('common.delete')}
            </Button>
          </>
        }
      >
        <div className="rounded-xl bg-coral/10 px-4 py-3 text-sm font-semibold text-[#b8463b]">
          {deleteTarget?.name}
        </div>
      </Dialog>
    </div>
  )
}

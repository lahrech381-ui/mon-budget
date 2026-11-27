import { useEffect, useState } from 'react'
import { useApp } from './context/AppContext'
import { Landing } from './pages/Landing'
import { SetupPage } from './pages/SetupPage'
import { DashboardPage } from './pages/DashboardPage'
import { ExpensesPage } from './pages/ExpensesPage'
import { BudgetPage } from './pages/BudgetPage'
import { ReportsPage } from './pages/ReportsPage'
import { SimulatorPage } from './pages/SimulatorPage'
import { ProfilesPage } from './pages/ProfilesPage'
import { SettingsPage } from './pages/SettingsPage'
import { AppShell } from './components/layout/AppShell'
import { Toaster } from './components/Toaster'

type View = 'landing' | 'setup' | 'edit' | 'app'

export default function App() {
  const { state, activeProfile, page, setActiveProfile } = useApp()
  const [view, setView] = useState<View>(() => (state.profiles.length > 0 ? 'app' : 'landing'))

  useEffect(() => {
    if (state.profiles.length === 0 && view === 'app') setView('landing')
  }, [state.profiles.length, view])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [page, view])

  if (view === 'landing') {
    return (
      <>
        <Landing onStart={() => setView('setup')} onOpenApp={() => setView('app')} />
        <Toaster />
      </>
    )
  }

  if (view === 'setup' || view === 'edit') {
    return (
      <>
        <SetupPage
          mode={view === 'edit' && activeProfile ? 'edit' : 'create'}
          onComplete={() => setView('app')}
          onCancel={() => setView(state.profiles.length > 0 ? 'app' : 'landing')}
        />
        <Toaster />
      </>
    )
  }

  if (!activeProfile) {
    return (
      <>
        <Landing onStart={() => setView('setup')} onOpenApp={() => setView('app')} />
        <Toaster />
      </>
    )
  }

  function renderPage() {
    switch (page) {
      case 'expenses':
        return <ExpensesPage />
      case 'budget':
        return <BudgetPage />
      case 'reports':
        return <ReportsPage />
      case 'simulator':
        return <SimulatorPage />
      case 'profiles':
        return (
          <ProfilesPage
            onCreate={() => setView('setup')}
            onEdit={(id) => {
              setActiveProfile(id)
              setView('edit')
            }}
          />
        )
      case 'settings':
        return <SettingsPage onEditProfile={() => setView('edit')} />
      case 'dashboard':
      default:
        return <DashboardPage />
    }
  }

  return (
    <>
      <AppShell onOpenLanding={() => setView('landing')}>{renderPage()}</AppShell>
      <Toaster />
    </>
  )
}

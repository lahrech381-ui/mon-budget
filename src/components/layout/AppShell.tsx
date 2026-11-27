import { useEffect, useState, type ReactNode } from 'react'
import { Sidebar, SidebarContent } from './Sidebar'
import { Topbar } from './Topbar'
import { ExpenseDialog } from '../ExpenseDialog'
import { useApp } from '../../context/AppContext'

export function AppShell({
  children,
  onOpenLanding,
}: {
  children: ReactNode
  onOpenLanding: () => void
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { t } = useApp()

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [mobileOpen])

  return (
    <div className="min-h-dvh bg-sand">
      <Sidebar onOpenLanding={onOpenLanding} />
      <div className="lg:ms-64">
        <Topbar onOpenMenu={() => setMobileOpen(true)} onOpenLanding={onOpenLanding} />
        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label={t('common.close')}
          />
          <div className="relative h-full w-[min(84vw,19rem)] animate-fade-up shadow-2xl">
            <SidebarContent
              onNavigate={() => setMobileOpen(false)}
              onOpenLanding={onOpenLanding}
              onClose={() => setMobileOpen(false)}
            />
          </div>
        </div>
      )}

      <ExpenseDialog />
    </div>
  )
}

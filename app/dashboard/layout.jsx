'use client'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import Sidebar from '@/components/dashboard/Sidebar'
import Header from '@/components/dashboard/Header'

export default function DashboardLayout({ children }) {
  const { profile, loading } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (loading)
    return (
      <main className="desk-loading" role="status">
        <span>Opening your workspace…</span>
        <div className="skeleton" />
      </main>
    )
  return (
    <div className="desk-shell">
      <a className="skip-link" href="#workspace-main">
        Skip to content
      </a>
      <Sidebar
        profile={profile}
        isMobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="desk-content">
        <Header profile={profile} onMenuClick={() => setMobileOpen(true)} />
        <main id="workspace-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  )
}

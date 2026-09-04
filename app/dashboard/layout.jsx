'use client'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import Sidebar from '@/components/dashboard/Sidebar'
import Header from '@/components/dashboard/Header'

export default function DashboardLayout({ children }) {
  const { profile, loading } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{
            width: '32px',
            height: '32px',
            margin: '0 auto 16px',
          }} />
          <p style={{
            color: 'var(--muted-foreground)',
            fontSize: '14px',
          }}>
            Loading ColdE...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: 'var(--background)',
    }}>

      {/* Sidebar */}
      <Sidebar
        profile={profile}
        isMobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        marginLeft: '240px',
        transition: 'margin-left 0.3s ease',
      }}
        className="main-content"
      >

        {/* Header */}
        <Header
          profile={profile}
          title="ColdE"
          subtitle="AI Email Outreach"
        />

        {/* Page Content */}
        <main style={{
          flex: 1,
          padding: '24px',
          overflowY: 'auto',
        }}
          className="main-padding"
        >
          {children}
        </main>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .main-content {
            margin-left: 0 !important;
          }
          .main-padding {
            padding: 16px !important;
          }
        }
      `}</style>
    </div>
  )
}
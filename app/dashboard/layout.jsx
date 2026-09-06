'use client'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import Sidebar from '@/components/dashboard/Sidebar'
import Header from '@/components/dashboard/Header'

export default function DashboardLayout({ children }) {
  const { profile, loading } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
        flexDirection: 'column',
        gap: '16px',
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #6366F1, #06B6D4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="white" strokeWidth="2" strokeLinecap="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </div>
        <div className="spinner" style={{ width: '24px', height: '24px' }} />
        <p style={{
          color: 'var(--muted-foreground)',
          fontSize: '13px',
        }}>
          Loading ColdE...
        </p>
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: 'var(--background)',
    }}>
      <Sidebar
        profile={profile}
        isMobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div
        className="main-content"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          marginLeft: '220px',
        }}
      >
        <Header
          profile={profile}
          onMenuClick={() => setMobileOpen(true)}
        />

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
          .main-content { margin-left: 0 !important; }
          .main-padding { padding: 16px !important; }
        }
      `}</style>
    </div>
  )
}
'use client'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import ThemeButton from '@/components/ThemeButton'
import Brand from '@/components/Brand'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function AdminLayout({ children }) {
  const { profile, loading } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  function isActive(href) {
    if (href === '/admin') return pathname === '/admin'
    return pathname.startsWith(href)
  }

  if (loading)
    return (
      <main className="desk-loading" role="status">
        Opening administration…
        <div className="skeleton" />
      </main>
    )
  if (profile?.role !== 'admin')
    return (
      <main className="desk-loading">
        <h1 className="page-title">Admin access required</h1>
        <p>Sign in with an administrator account to continue.</p>
        <Link href="/dashboard">Return to dashboard</Link>
      </main>
    )
  return (
    <div className="admin-workspace">
      <a className="skip-link" href="#admin-content">
        Skip to content
      </a>
      <header className="admin-mast">
        <Brand href="/admin" />
        <strong>Administration</strong>
        <ThemeButton />
      </header>
      <nav className="admin-navigation" aria-label="Administration">
        {[
          ['Overview', '/admin'],
          ['All users', '/admin/users'],
          ['Beta access', '/admin/beta'],
          ['All emails', '/admin/emails'],
        ].map(([label, href]) => (
          <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}>
            {label}
          </Link>
        ))}
        <Link href="/dashboard">Workspace</Link>
        <button type="button" onClick={handleLogout} disabled={loggingOut}>
          {loggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </nav>
      <main id="admin-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  )
}

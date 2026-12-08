'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Brand from '@/components/Brand'
import { createClient } from '@/lib/supabase/client'

// SVG Icons — clean and minimal
const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Campaigns', href: '/dashboard/campaigns' },
  { label: 'Discovery & contacts', href: '/dashboard/discovery' },
  { label: 'Billing', href: '/dashboard/billing' },
  { label: 'Send Emails', href: '/dashboard/emails' },
  { label: 'Email Log', href: '/dashboard/log' },
  { label: 'Portfolio', href: '/dashboard/portfolio' },
  { label: 'Settings', href: '/dashboard/settings' },
]

export default function Sidebar({ profile, isMobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  function isActive(href) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  const drawer = useRef(null)
  useEffect(() => {
    if (isMobileOpen && !drawer.current.open) drawer.current.showModal()
    if (!isMobileOpen && drawer.current.open) drawer.current.close()
  }, [isMobileOpen])

  const navigation = (
    <>
      <Brand href="/dashboard" />
      <nav aria-label="Workspace">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? 'page' : undefined}
            onClick={onMobileClose}
          >
            {item.label}
          </Link>
        ))}
        {profile?.role === 'admin' && (
          <Link href="/admin" onClick={onMobileClose}>
            Admin panel
          </Link>
        )}
      </nav>
      <div className="desk-account">
        <strong>{profile?.full_name || 'Your account'}</strong>
        <button type="button" disabled={loggingOut} onClick={handleLogout}>
          {loggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </>
  )
  return (
    <>
      <aside className="desk-sidebar">{navigation}</aside>
      <dialog
        ref={drawer}
        aria-label="Workspace navigation"
        className="desk-drawer"
        onClose={onMobileClose}
      >
        <button type="button" className="btn-secondary" onClick={onMobileClose}>
          Close menu
        </button>
        {navigation}
      </dialog>
    </>
  )
}

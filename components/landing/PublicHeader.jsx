'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import Brand from '@/components/Brand'
import ThemeButton from '@/components/ThemeButton'
import styles from './PublicHeader.module.css'

const sections = [['How it works', '#how-it-works'], ['Example email', '#example-email'], ['Pricing', '#pricing']]

export default function PublicHeader() {
  const menu = useRef(null)
  const [open, setOpen] = useState(false)
  const links = sections.map(([label, href]) => <a key={href} href={href} onClick={() => menu.current?.close()}>{label}</a>)
  return (
    <header className={styles.header}>
      <Brand />
      <nav className={styles.links} aria-label="Page sections">{links}</nav>
      <div className={styles.actions}>
        <ThemeButton />
        <Link className={styles.signin} href="/login">Sign in</Link>
        <Link className="btn-primary button-sm" href="/signup">Start free trial</Link>
        <button className={`btn-icon ${styles.menuToggle}`} type="button" aria-label="Open navigation" aria-expanded={open} aria-controls="public-menu"
          onClick={() => { menu.current.showModal(); setOpen(true) }}>
          <span className={styles.menuLines} aria-hidden="true" />
        </button>
      </div>
      <dialog id="public-menu" ref={menu} className={styles.menu} aria-label="Site navigation" onClose={() => setOpen(false)}>
        <div className={styles.menuHead}><Brand /><button className="btn-secondary" onClick={() => menu.current.close()}>Close menu</button></div>
        <nav aria-label="Mobile navigation">{links}<Link href="/login">Sign in</Link><Link href="/signup">Start free trial</Link></nav>
      </dialog>
    </header>
  )
}

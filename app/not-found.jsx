import Link from 'next/link'
import Brand from '@/components/Brand'

export default function NotFound() {
  return (
    <main className="auth-desk">
      <header>
        <Brand />
      </header>
      <section className="auth-sheet">
        <h1 className="heading-3">Page not found</h1>
        <p>
          This address doesn’t lead to a ColdE page. You can return home or open your workspace.
        </p>
        <Link href="/dashboard" className="btn-primary">
          Open workspace
        </Link>
        <Link href="/">Return home</Link>
      </section>
    </main>
  )
}

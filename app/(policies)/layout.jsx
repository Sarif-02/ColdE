import Link from 'next/link'
import styles from './policies.module.css'

export default function PoliciesLayout({ children }) {
  return <main className={styles.page}>
    <nav aria-label="ColdE information">
      <Link href="/">ColdE</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/acceptable-use">Acceptable use</Link>
      <Link href="/support">Support</Link>
    </nav>
    <article>{children}</article>
    <footer>
      ColdE is operated by {process.env.COLDE_OPERATOR_NAME?.trim() || 'Sharif Khan'} in India.
      {' '}<Link href="/support">Contact the operator</Link>
      <p>Updated 12 December 2026</p>
    </footer>
  </main>
}

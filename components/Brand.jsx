import Image from 'next/image'
import Link from 'next/link'
import styles from './Brand.module.css'

export default function Brand({ href = '/' }) {
  return (
    <Link href={href} className={styles.brand} aria-label="ColdE home">
      <Image src="/postal-mark.svg" width={42} height={32} alt="" />
      <span>ColdE</span>
    </Link>
  )
}

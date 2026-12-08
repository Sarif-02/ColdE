import Image from 'next/image'
import Link from 'next/link'
import Brand from '@/components/Brand'
import PublicHeader from '@/components/landing/PublicHeader'
import CampaignGuide from '@/components/landing/CampaignGuide'
import TargetMarkets from '@/components/landing/TargetMarkets'
import styles from './landing.module.css'

export default function LandingPage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <PublicHeader />
      <main id="main">
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.pitch}>
            <h1 id="hero-heading" className={`heading-1 ${styles.headline}`}>Your next client<br /> has no website.</h1>
            <p className={styles.lead}>Review local businesses and their websites. Draft a personal message, send it to a contact who’s given permission, and keep track of replies.</p>
            <div className={styles.offer}>
              <Link href="/signup" className="btn-primary">Start free trial</Link>
              <span className="caption-2">14 days free · Plans from $29/mo</span>
            </div>
          </div>
          <figure className={styles.postcard}>
            <div className={styles.stock} aria-hidden="true" />
            <div className={styles.stamp}>
              <div className={styles.stampHeader}><span>ColdE post</span><span>Campaign example</span></div>
              <Image src="/bristol-bakery.webp" alt="Engraved illustration of a corner bakery with a striped awning" width={900} height={600} preload className={styles.artwork} />
              <div className={styles.stampCaption}><span>Bristol</span><span>United Kingdom</span></div>
            </div>
            <figcaption className={styles.dispatch}><span className="caption-4">Sample subject</span><a href="#example-email">A menu for your Bristol bakery</a></figcaption>
          </figure>
        </section>
        <TargetMarkets />
        <CampaignGuide />
      </main>
      <footer className={styles.footer}>
        <Brand />
        <nav aria-label="Footer"><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a><Link href="/login">Sign in</Link></nav>
      </footer>
    </>
  )
}

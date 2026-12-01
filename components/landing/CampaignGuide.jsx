'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import styles from './CampaignGuide.module.css'

const plans = [
  { name: 'Starter', price: 29, emails: '200', campaigns: '1 active campaign' },
  { name: 'Growth', price: 59, emails: '500', campaigns: '3 active campaigns' },
  { name: 'Pro', price: 99, emails: '1,500', campaigns: 'Unlimited campaigns' },
]

const questions = [
  {
    question: 'Which businesses can I look for?',
    answer: 'Choose a trade such as bakeries, salons, gyms or dentists. Pick a country and add a city to narrow your search to local businesses with no listed website.',
  },
  {
    question: 'Can I use my own words?',
    answer: 'Yes. Write a subject and a template, or tell the AI what you offer and which details to include. You can add a portfolio link and preview a sample before launching.',
  },
  {
    question: 'Which address sends my email?',
    answer: 'Your connected email address. Open Settings to connect Gmail with Google or enter the SMTP details for your mailbox.',
  },
  {
    question: 'What happens if someone replies?',
    answer: 'Open the email log to check for replies or mark a conversation as replied. When automatic follow up is enabled, ColdE follows up after three days if it has no reply recorded.',
  },
  {
    question: 'Does my laptop need to stay on?',
    answer: 'No. Set the sending days, hours, time zone and daily limit in your campaign. It keeps its schedule while you’re offline, and you can pause it from Campaigns.',
  },
  {
    question: 'Why choose ColdE over Apollo or Instantly?',
    answer: 'If you sell first websites, start with the trade and town you want to work with. ColdE finds businesses with no listed website and prepares that first introduction in the same campaign. Plans start at $29 a month.',
  },
]

const tagline = [
  'Keep the introductions going',
  'while you build the websites.',
]

function Tagline() {
  const heading = useRef(null)

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return

    const element = heading.current
    const words = element.querySelectorAll('[data-word]')
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting)
      visible.forEach(({ target }, index) => {
        target.style.setProperty('--word-delay', `${index * 50}ms`)
        target.dataset.visible = 'true'
        observer.unobserve(target)
      })
    }, { rootMargin: '0px 0px -12% 0px' })

    element.dataset.reveal = 'true'
    words.forEach(word => observer.observe(word))
    return () => {
      observer.disconnect()
      delete element.dataset.reveal
    }
  }, [])

  return (
    <section className={styles.tagline} aria-labelledby="guide-tagline">
      <div className={styles.wrap}>
        <h2 className={`heading-2 ${styles.statement}`} id="guide-tagline" ref={heading}>
          <span className="sr-only">{tagline.join(' ')}</span>
          {tagline.map(line => (
            <span key={line} aria-hidden="true" className={styles.line}>
              {line.split(' ').map((word, index) => (
                <span key={word}>{index > 0 && ' '}<span data-word>{word}</span></span>
              ))}
            </span>
          ))}
        </h2>
      </div>
    </section>
  )
}

export default function CampaignGuide() {
  return (
    <>
      <section id="how-it-works" aria-labelledby="guide-title" className={`${styles.wrap} ${styles.section}`}>
        <div className={styles.walkthrough}>
          <div>
            <h2 id="guide-title" className={`heading-2 ${styles.heading}`}>One campaign,<br />from brief to inbox.</h2>
            <ol className={styles.steps}>
              <li>
                <h3 className="title-2">Choose a trade and a town</h3>
                <p className="body-3">For this campaign, look for bakeries in Bristol, UK, with no website listed.</p>
              </li>
              <li>
                <h3 className="title-2">Give the owner a reason to reply</h3>
                <p className="body-3">Offer something specific, like a menu customers can read on their phones. Use your own template or give the AI a brief.</p>
              </li>
              <li>
                <h3 className="title-2">Set the sending window</h3>
                <p className="body-3">Send up to ten introductions each weekday for a week. Leave follow up on to check in after three days.</p>
              </li>
            </ol>
          </div>
          <figure id="example-email" className={styles.letter}>
            <figcaption className={`caption-4 ${styles.caption}`}>Email preview · manual template</figcaption>
            <div className={styles.message}>
              <dl className={styles.subject}>
                <dt className={`caption-4 ${styles.meta}`}>Subject</dt>
                <dd className="heading-5">A menu for your Bristol bakery</dd>
              </dl>
              <div className={`body-3 ${styles.letterBody}`}>
                <p>Hi there,</p>
                <p>I couldn’t find a website for your bakery in Bristol. Would it help to have one page with your menu, hours and directions?</p>
                <p>Happy to send a sketch if you’d like to see it.</p>
              </div>
            </div>
            <dl className={styles.schedule}>
              <div><dt>Send days</dt><dd>Mon to Fri</dd></div>
              <div><dt>Local time</dt><dd>09:00 to 18:00 · London</dd></div>
              <div><dt>Daily limit</dt><dd>10 emails</dd></div>
            </dl>
          </figure>
        </div>
      </section>

      <Tagline />

      <section id="pricing" aria-labelledby="pricing-title" className={`${styles.wrap} ${styles.section}`}>
        <div className={styles.pricingHeading}>
          <h2 id="pricing-title" className={`heading-2 ${styles.heading}`}>Pricing</h2>
          <p className="body-3">Try any plan free for 14 days.<br />Prices are in US dollars.</p>
        </div>
        <ul className={styles.plans}>
          {plans.map(plan => (
            <li key={plan.name} className={styles.plan}>
              <h3 className="heading-5">{plan.name}</h3>
              <p className={styles.price}><span className="heading-4">${plan.price}</span><span className="caption-2"> / month</span></p>
              <div className={`body-6 ${styles.terms}`}>
                <p>{plan.emails} emails per month</p>
                <p>{plan.campaigns}</p>
              </div>
              <Link href="/signup" className={`btn-secondary ${styles.planLink}`} aria-label={`Start free trial for ${plan.name}`}>Start free trial</Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="faq" aria-labelledby="faq-title" className={`${styles.wrap} ${styles.faq}`}>
        <h2 id="faq-title" className={`heading-2 ${styles.heading}`}>Before you start</h2>
        <div className={styles.questions}>
          {questions.map(({ question, answer }) => (
            <details key={question} name="homepage-faq">
              <summary className="title-2">{question}<span className={styles.disclosure} aria-hidden="true" /></summary>
              <p className="body-3">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="guide-trial" className={`${styles.wrap} ${styles.trial}`}>
        <h2 id="guide-trial" className={`heading-2 ${styles.heading}`}>Which town will<br />you start with?</h2>
        <Link href="/signup" className="btn-primary">Start free trial</Link>
      </section>
    </>
  )
}

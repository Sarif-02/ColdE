'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'

// ─── ICONS ───────────────────────────────────────────────────────
const Send = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
const ArrowRight = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
const Play = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
const Check = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
const Star = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
const Zap = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
const Globe = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
const Bot = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/></svg>
const Mail = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
const Target = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
const Shield = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
const Clock = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
const Moon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
const Sun = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
const MenuIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
const X = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>

// ─── COUNTER HOOK ─────────────────────────────────────────────────
function useCounter(target, duration = 2000) {
  const [value, setValue] = useState(0)
  const [started, setStarted] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStarted(true) }, { threshold: 0.3 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [])
  useEffect(() => {
    if (!started) return
    let start = null
    const step = (ts) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const ease = 1 - Math.pow(1 - progress, 3)
      setValue(Math.floor(target * ease))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [started, target, duration])
  return [value, ref]
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────
export default function LandingPage() {
  const [dark, setDark] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeFeature, setActiveFeature] = useState(0)
  const [emailIndex, setEmailIndex] = useState(0)

  // Counters
  const [emails, emailsRef] = useCounter(48250)
  const [businesses, bizRef] = useCounter(12400)
  const [replies, repliesRef] = useCounter(3180)

  // Rotate live emails in dashboard
  const liveEmails = [
    { biz: "John's Bakery", country: '🇬🇧', niche: 'Bakery', status: 'Replied', color: '#10B981' },
    { biz: "Sara's Salon", country: '🇺🇸', niche: 'Salon', status: 'Opened', color: '#06B6D4' },
    { biz: "Mike's Gym", country: '🇦🇺', niche: 'Gym', status: 'Sent', color: '#6366F1' },
    { biz: "Rose Florist", country: '🇨🇦', niche: 'Florist', status: 'Replied', color: '#10B981' },
    { biz: "Blue Dental", country: '🇳🇿', niche: 'Dentist', status: 'Sent', color: '#6366F1' },
  ]
  useEffect(() => {
    const t = setInterval(() => setEmailIndex(i => (i + 1) % liveEmails.length), 2000)
    return () => clearInterval(t)
  }, [])

  // Rotate features
  useEffect(() => {
    const t = setInterval(() => setActiveFeature(i => (i + 1) % features.length), 3500)
    return () => clearInterval(t)
  }, [])

  const T = dark ? D : L

  return (
    <>
      <style>{CSS(dark)}</style>
      <div className="root" style={{ '--bg': T.bg, '--bg2': T.bg2, '--card': T.card, '--border': T.border, '--text': T.text, '--muted': T.muted, '--nav': T.nav }}>

        {/* ── NAV ───────────────────────────────────────── */}
        <nav className="nav">
          <div className="nav-inner">
            <Link href="/" className="logo">
              <div className="logo-icon"><Send /></div>
              <span className="logo-text">ColdE</span>
            </Link>

            <div className="nav-links">
              {['Features', 'How it works', 'Pricing'].map(l => (
                <a key={l} href={`#${l.toLowerCase().replace(/\s+/g, '-')}`} className="nav-a">{l}</a>
              ))}
            </div>

            <div className="nav-right">
              <button className="theme-btn" onClick={() => setDark(!dark)} aria-label="Toggle theme">
                {dark ? <Sun /> : <Moon />}
              </button>
              <Link href="/login" className="btn-ghost hide-sm">Sign in</Link>
              <Link href="/signup" className="btn-cta">
                Get started free <ArrowRight />
              </Link>
              <button className="mobile-menu-btn show-sm" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
                {menuOpen ? <X /> : <MenuIcon />}
              </button>
            </div>
          </div>

          {/* Mobile menu */}
          {menuOpen && (
            <div className="mobile-menu">
              {['Features', 'How it works', 'Pricing'].map(l => (
                <a key={l} href={`#${l.toLowerCase().replace(/\s+/g, '-')}`} className="mobile-a" onClick={() => setMenuOpen(false)}>{l}</a>
              ))}
              <Link href="/login" className="mobile-a" onClick={() => setMenuOpen(false)}>Sign in</Link>
              <Link href="/signup" className="btn-cta w100" onClick={() => setMenuOpen(false)}>Get started free</Link>
            </div>
          )}
        </nav>

        {/* ── TICKER ───────────────────────────────────── */}
        <div className="ticker-bar">
          <div className="ticker-track">
            {[...Array(3)].map((_, i) => (
              <span key={i} className="ticker-inner">
                {['🇬🇧 Bakery London — emailed', '🇺🇸 Salon New York — replied ✓', '🇦🇺 Dentist Sydney — opened', '🇨🇦 Gym Toronto — contacted', '🇩🇪 Restaurant Berlin — emailed', '🇸🇬 Hotel Singapore — replied ✓', '🇳🇿 Florist Auckland — sent', '🇦🇪 Spa Dubai — emailed'].map((t, j) => (
                  <span key={j} className="ticker-item">
                    <span className="ticker-dot" />
                    {t}
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* ── HERO ─────────────────────────────────────── */}
        <section className="hero">
          {/* Orbs */}
          <div className="orb orb1" />
          <div className="orb orb2" />
          <div className="orb orb3" />

          <div className="hero-content">
            {/* Badge */}
            <div className="hero-badge">
              <span className="pulse-dot" />
              <Zap />
              AI-powered · 24/7 fully automated outreach
            </div>

            {/* Headline */}
            <h1 className="hero-h1">
              Find clients<br />
              <span className="neon-text">while you sleep</span>
            </h1>

            <p className="hero-sub">
              ColdE finds businesses without websites, writes a unique AI email for each one, and sends them automatically from your inbox — every single day.
            </p>

            {/* CTAs */}
            <div className="hero-ctas">
              <Link href="/signup" className="btn-cta btn-cta-lg">
                <Zap /> Start for free — no card needed
              </Link>
              <button className="btn-play" onClick={() => {}}>
                <span className="play-icon"><Play /></span>
                See it in action
              </button>
            </div>

            {/* Social proof */}
            <div className="social-proof">
              <div className="avatar-stack">
                {['S', 'R', 'A', 'M', 'K'].map((l, i) => (
                  <div key={i} className="avatar" style={{ marginLeft: i === 0 ? 0 : -10, background: `hsl(${i * 60 + 240},70%,55%)` }}>{l}</div>
                ))}
              </div>
              <div className="stars">
                {[...Array(5)].map((_, i) => <span key={i} style={{ color: '#F59E0B' }}><Star /></span>)}
                <span className="proof-text">Trusted by 500+ freelancers</span>
              </div>
            </div>
          </div>

          {/* ── DASHBOARD MOCKUP ─────────────────────── */}
          <div className="dashboard-wrap">
            {/* Floating badges */}
            <div className="float-badge float-top-left">
              <span className="pulse-dot" />
              <span>Sara replied — interested! 🎉</span>
            </div>
            <div className="float-badge float-bottom-right" style={{ animationDelay: '-3s' }}>
              <span style={{ color: '#10B981', fontWeight: 700 }}>+12</span>
              <span style={{ color: 'var(--muted)', fontSize: 11 }}>replies today</span>
            </div>

            {/* Window */}
            <div className="dash-window">
              {/* Chrome */}
              <div className="dash-chrome">
                <span className="chrome-dot" style={{ background: '#FF5F57' }} />
                <span className="chrome-dot" style={{ background: '#FEBC2E' }} />
                <span className="chrome-dot" style={{ background: '#28C840' }} />
                <span className="chrome-url">colde.app/dashboard</span>
                <span className="dash-live"><span className="pulse-dot" style={{ width: 6, height: 6 }} />Live</span>
              </div>

              {/* Body */}
              <div className="dash-body">
                {/* Sidebar */}
                <div className="dash-sidebar">
                  <div className="dash-logo"><Send /></div>
                  {['📊', '🎯', '📧', '📋', '🔗', '⚙️'].map((ic, i) => (
                    <div key={i} className={`dash-nav-item ${i === 0 ? 'active' : ''}`}>{ic}</div>
                  ))}
                </div>

                {/* Main */}
                <div className="dash-main">
                  {/* Greeting */}
                  <div className="dash-greeting">
                    <span className="dash-greeting-text">Good morning, Sarif 👋</span>
                    <span className="dash-new-campaign">+ New Campaign</span>
                  </div>

                  {/* Stats */}
                  <div className="dash-stats">
                    {[
                      { label: 'Total Sent', val: '1,247', color: '#6366F1', icon: '📧' },
                      { label: 'Today', val: '23/50', color: '#10B981', icon: '📅' },
                      { label: 'Campaigns', val: '3', color: '#F59E0B', icon: '🎯' },
                      { label: 'Replies', val: '12', color: '#06B6D4', icon: '💬' },
                    ].map(s => (
                      <div key={s.label} className="dash-stat-card">
                        <div className="dash-stat-icon">{s.icon}</div>
                        <div className="dash-stat-val" style={{ color: s.color }}>{s.val}</div>
                        <div className="dash-stat-label">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Live email rows */}
                  <div className="dash-table">
                    <div className="dash-table-header">
                      <span>Business</span>
                      <span className="hide-xs">Niche</span>
                      <span>Status</span>
                    </div>
                    {liveEmails.map((row, i) => (
                      <div key={i} className={`dash-row ${i === emailIndex ? 'dash-row-active' : ''}`}>
                        <span className="dash-row-biz">
                          <span>{row.country}</span>
                          <span className="dash-row-name">{row.biz}</span>
                        </span>
                        <span className="dash-row-niche hide-xs">{row.niche}</span>
                        <span className="dash-status" style={{ color: row.color, background: row.color + '18', borderColor: row.color + '30' }}>
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Progress bar */}
                  <div className="dash-progress-wrap">
                    <div className="dash-progress-labels">
                      <span>Today's limit</span>
                      <span style={{ color: '#6366F1', fontWeight: 600 }}>23/50 sent</span>
                    </div>
                    <div className="dash-progress-bar">
                      <div className="dash-progress-fill" style={{ width: '46%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── STATS ─────────────────────────────────── */}
        <section className="stats-section">
          <div className="stats-grid" ref={emailsRef}>
            {[
              { ref: emailsRef, val: emails, suffix: '+', label: 'Emails sent on platform', color: '#6366F1' },
              { ref: bizRef, val: businesses, suffix: '+', label: 'Businesses found', color: '#06B6D4' },
              { ref: repliesRef, val: replies, suffix: '+', label: 'Replies received', color: '#10B981' },
              { ref: null, val: null, display: '24/7', label: 'Automated — never stops', color: '#8B5CF6' },
            ].map((s, i) => (
              <div key={i} className="stat-block" ref={i < 3 ? s.ref : null}>
                <div className="stat-num" style={{ color: s.color }}>
                  {s.display || (s.val?.toLocaleString() + s.suffix)}
                </div>
                <div className="stat-label-text">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── HOW IT WORKS ─────────────────────────── */}
        <section className="section" id="how-it-works">
          <div className="section-inner">
            <div className="section-header">
              <span className="section-tag"><Globe /> How it works</span>
              <h2 className="section-h2">Three steps.<br /><span className="neon-text">Zero manual work.</span></h2>
              <p className="section-sub">Set it up once. ColdE runs the full pipeline automatically while you focus on closing deals.</p>
            </div>

            <div className="steps-grid">
              {[
                {
                  step: '01', icon: <Globe />, color: '#6366F1', glow: '#6366F120',
                  title: 'Finds businesses without websites',
                  desc: 'Searches any niche in any city — restaurants, salons, dentists, gyms. Filters only businesses with no website.',
                  tag: 'Google Places API',
                  detail: ['Niche selector with 35+ categories', 'Country + city targeting', 'Automatic website detection'],
                },
                {
                  step: '02', icon: <Bot />, color: '#8B5CF6', glow: '#8B5CF620',
                  title: 'AI writes a unique email per business',
                  desc: 'Gemini reads your briefing, portfolio and the business — writes a genuinely personal pitch. Never a template.',
                  tag: 'Gemini AI',
                  detail: ['Must include / must not include rules', 'Portfolio link scanning', 'JSON-mode structured output'],
                },
                {
                  step: '03', icon: <Mail />, color: '#06B6D4', glow: '#06B6D420',
                  title: 'Sends from your own email — 24/7',
                  desc: 'Emails go from your Gmail on your schedule. Replies land directly with you. ColdE is completely invisible.',
                  tag: 'Nodemailer + Gmail OAuth',
                  detail: ['Daily limit control', 'Natural send spacing', 'Replies go straight to you'],
                },
              ].map(item => (
                <div key={item.step} className="step-card">
                  <div className="step-num" style={{ color: item.color }}>{item.step}</div>
                  <div className="step-icon-wrap" style={{ background: item.glow, borderColor: item.color + '30' }}>
                    <span style={{ color: item.color }}>{item.icon}</span>
                  </div>
                  <h3 className="step-title">{item.title}</h3>
                  <p className="step-desc">{item.desc}</p>
                  <ul className="step-list">
                    {item.detail.map(d => (
                      <li key={d} className="step-li">
                        <span style={{ color: item.color }}><Check /></span>
                        {d}
                      </li>
                    ))}
                  </ul>
                  <span className="code-tag" style={{ color: item.color, borderColor: item.color + '30', background: item.glow }}>
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FEATURES ──────────────────────────────── */}
        <section className="section" id="features" style={{ borderTop: `1px solid var(--border)` }}>
          <div className="section-inner">
            <div className="section-header">
              <span className="section-tag"><Zap /> Features</span>
              <h2 className="section-h2">Built for freelancers who<br /><span className="neon-text">don't want to chase clients</span></h2>
            </div>

            <div className="features-layout">
              {/* Left — feature list */}
              <div className="features-list">
                {features.map((f, i) => (
                  <div key={i} className={`feature-item ${activeFeature === i ? 'feature-item-active' : ''}`} onClick={() => setActiveFeature(i)}>
                    <div className="feature-icon-sm" style={{ background: f.color + '18', color: f.color }}>{f.icon}</div>
                    <div>
                      <div className="feature-title">{f.title}</div>
                      {activeFeature === i && <div className="feature-desc-sm">{f.desc}</div>}
                    </div>
                    {activeFeature === i && <div className="feature-active-dot" style={{ background: f.color }} />}
                  </div>
                ))}
              </div>

              {/* Right — feature visual */}
              <div className="feature-visual">
                {features.map((f, i) => activeFeature === i && (
                  <div key={i} className="feature-card-big" style={{ borderColor: f.color + '25' }}>
                    <div className="feature-card-header" style={{ borderBottomColor: f.color + '20' }}>
                      <span className="feature-card-tag" style={{ color: f.color, background: f.color + '15' }}>{f.tag}</span>
                    </div>
                    <div className="feature-card-body">{f.visual}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── PRICING ───────────────────────────────── */}
        <section className="section" id="pricing" style={{ borderTop: `1px solid var(--border)` }}>
          <div className="section-inner">
            <div className="section-header">
              <span className="section-tag">💰 Pricing</span>
              <h2 className="section-h2">One client pays for<br /><span className="neon-text">months of ColdE</span></h2>
              <p className="section-sub">Simple transparent pricing. 14-day free trial. No credit card required.</p>
            </div>

            <div className="pricing-grid">
              {[
                {
                  name: 'Starter', price: '$29', period: '/mo',
                  desc: 'For freelancers just starting out',
                  features: ['200 emails/month', '1 active campaign', 'AI email writing', 'Portfolio link scanning', 'Email log + CSV export'],
                  cta: 'Start free trial', popular: false,
                },
                {
                  name: 'Growth', price: '$59', period: '/mo',
                  desc: 'For agencies doing consistent outreach',
                  features: ['500 emails/month', '3 active campaigns', 'Everything in Starter', 'Follow-up emails', 'Custom time windows', 'Priority support'],
                  cta: 'Start free trial', popular: true,
                },
                {
                  name: 'Pro', price: '$99', period: '/mo',
                  desc: 'For serious growth operations',
                  features: ['1,500 emails/month', 'Unlimited campaigns', 'Everything in Growth', 'Auto reply detection', 'Bulk lead import', 'Dedicated support'],
                  cta: 'Start free trial', popular: false,
                },
              ].map(plan => (
                <div key={plan.name} className={`plan-card ${plan.popular ? 'plan-popular' : ''}`}>
                  {plan.popular && <div className="popular-badge"><Zap />Most popular</div>}
                  <div className="plan-name">{plan.name}</div>
                  <div className="plan-price">
                    <span className="plan-amount" style={{ color: plan.popular ? '#fff' : 'var(--text)' }}>{plan.price}</span>
                    <span className="plan-period">{plan.period}</span>
                  </div>
                  <div className="plan-desc">{plan.desc}</div>
                  <div className="plan-divider" />
                  <ul className="plan-features">
                    {plan.features.map(f => (
                      <li key={f} className="plan-feature">
                        <span className="check-icon" style={{ color: plan.popular ? '#fff' : '#10B981' }}><Check /></span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link href="/signup" className={`plan-cta ${plan.popular ? 'plan-cta-popular' : ''}`}>
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>
            <p className="pricing-note">All plans include 14-day free trial · Cancel anytime · No setup fees</p>
          </div>
        </section>

        {/* ── TESTIMONIAL ───────────────────────────── */}
        <section className="section" style={{ borderTop: `1px solid var(--border)` }}>
          <div className="section-inner">
            <div className="testimonial-card">
              <div className="quote-mark">"</div>
              <p className="quote-text">
                ColdE helped me land my first international client within a week. I was sleeping while it was sending personalized emails. The AI writes better cold emails than I ever could manually.
              </p>
              <div className="quote-author">
                <div className="quote-avatar">S</div>
                <div>
                  <div className="quote-name">Sarif</div>
                  <div className="quote-role">Freelance Web Developer · India</div>
                </div>
                <div className="quote-stars">
                  {[...Array(5)].map((_, i) => <span key={i} style={{ color: '#F59E0B' }}><Star /></span>)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────── */}
        <section className="cta-section">
          <div className="cta-orb" />
          <div className="cta-inner">
            <div className="cta-badge"><Zap /> Free to start. No card required.</div>
            <h2 className="cta-h2">
              Ready to get your first<br />
              <span className="neon-text">international client?</span>
            </h2>
            <p className="cta-sub">Set up in 5 minutes. ColdE starts finding and emailing businesses tonight — while you sleep.</p>
            <div className="cta-buttons">
              <Link href="/signup" className="btn-cta btn-cta-lg">
                <Zap /> Get started free
              </Link>
              <Link href="/login" className="btn-ghost-lg">Sign in to dashboard →</Link>
            </div>
            <div className="cta-features">
              {['14-day free trial', 'No credit card', 'Cancel anytime', 'Deploy in 5 min'].map(f => (
                <span key={f} className="cta-feature">
                  <span style={{ color: '#10B981' }}><Check /></span>{f}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── FOOTER ────────────────────────────────── */}
        <footer className="footer">
          <div className="footer-inner">
            <div className="footer-grid">
              <div className="footer-brand">
                <div className="logo" style={{ marginBottom: 12 }}>
                  <div className="logo-icon"><Send /></div>
                  <span className="logo-text">ColdE</span>
                </div>
                <p className="footer-desc">AI-powered cold email outreach that finds international clients for freelancers and agencies automatically.</p>
              </div>
              {[
                { label: 'Platform', links: ['Dashboard', 'Campaigns', 'Email Log', 'Portfolio Links', 'Settings'] },
                { label: 'Solutions', links: ['For Freelancers', 'For Agencies', 'Web Designers', 'International'] },
                { label: 'Company', links: ['Pricing', 'Blog', 'Privacy Policy', 'Terms of Service'] },
              ].map(col => (
                <div key={col.label} className="footer-col">
                  <div className="footer-col-title">{col.label}</div>
                  {col.links.map(l => <a key={l} href="#" className="footer-link">{l}</a>)}
                </div>
              ))}
            </div>
            <div className="footer-bottom">
              <span className="footer-copy">© 2026 ColdE Technologies. All rights reserved.</span>
              <div className="footer-legal">
                {['Privacy', 'Terms', 'Cookies'].map(l => <a key={l} href="#" className="footer-legal-link">{l}</a>)}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}

// ─── FEATURES DATA ────────────────────────────────────────────────
const features = [
  {
    title: 'Must Include / Must Not Include',
    desc: 'Tell AI exactly what to say and what to never mention in every single email.',
    icon: <Shield />, color: '#6366F1', tag: 'Prompt Engineering',
    visual: (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ padding: 14, borderRadius: 10, border: '1px solid rgba(16,185,129,.25)', background: 'rgba(16,185,129,.06)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#10B981', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '.05em' }}>✅ Must Include</div>
          {['Free mockup offer', 'Portfolio link', '5-day delivery', 'Money back guarantee'].map(t => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7, fontSize: 13, color: '#10B981' }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#10B981', flexShrink: 0 }} />{t}
            </div>
          ))}
        </div>
        <div style={{ padding: 14, borderRadius: 10, border: '1px solid rgba(239,68,68,.25)', background: 'rgba(239,68,68,.06)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#EF4444', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '.05em' }}>❌ Must NOT Include</div>
          {['Pricing details', 'Word "cheap"', 'Competitor names', 'Pushy language'].map(t => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7, fontSize: 13, color: '#EF4444' }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#EF4444', flexShrink: 0 }} />{t}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: 'AI Portfolio Scanning',
    desc: 'Add your portfolio link once. AI reads it and references your actual work in every email.',
    icon: <Bot />, color: '#8B5CF6', tag: 'Gemini AI',
    visual: (
      <div>
        <div style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(139,92,246,.2)', background: 'rgba(139,92,246,.06)', marginBottom: 10, fontSize: 12 }}>
          <span style={{ color: '#8B5CF6', fontWeight: 600 }}>🔗 Portfolio URL:</span>
          <span style={{ color: '#64748B', marginLeft: 6 }}>sharifstudio.com</span>
        </div>
        <div style={{ padding: 14, borderRadius: 8, border: '1px solid rgba(139,92,246,.15)', background: 'rgba(139,92,246,.04)', fontSize: 13, color: '#94A3B8', lineHeight: 1.7 }}>
          <span style={{ color: '#8B5CF6', fontWeight: 600 }}>🤖 AI Summary:</span>
          <br />"Sarif is a web designer specializing in small business websites. Built Dentora dental clinic and Habib Libas fashion store. Offers professional sites from $299 with 5-day delivery."
        </div>
      </div>
    ),
  },
  {
    title: 'Smart Campaign Scheduling',
    desc: 'Set daily limits, time windows, days of week. Emails space out naturally to avoid spam filters.',
    icon: <Clock />, color: '#06B6D4', tag: 'Vercel Cron',
    visual: (
      <div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {[1, 10, 20, 30, 50, 70, 100].map(n => (
            <span key={n} style={{ padding: '5px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600, border: n === 30 ? '2px solid #06B6D4' : '1px solid rgba(6,182,212,.2)', background: n === 30 ? 'rgba(6,182,212,.15)' : 'rgba(6,182,212,.05)', color: n === 30 ? '#06B6D4' : '#64748B' }}>{n}</span>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
          {[{ l: 'Send from', v: '09:00 AM' }, { l: 'Send until', v: '06:00 PM' }].map(f => (
            <div key={f.l} style={{ padding: 10, borderRadius: 8, border: '1px solid rgba(6,182,212,.2)', background: 'rgba(6,182,212,.05)' }}>
              <div style={{ fontSize: 11, color: '#64748B', marginBottom: 3 }}>{f.l}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#06B6D4' }}>{f.v}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => (
            <span key={d} style={{ flex: 1, textAlign: 'center', padding: '5px 0', borderRadius: 6, fontSize: 11, fontWeight: 600, background: i < 5 ? 'rgba(6,182,212,.15)' : 'rgba(100,116,139,.08)', color: i < 5 ? '#06B6D4' : '#64748B', border: i < 5 ? '1px solid rgba(6,182,212,.25)' : '1px solid rgba(100,116,139,.1)' }}>{d}</span>
          ))}
        </div>
      </div>
    ),
  },
  {
    title: 'Complete Email Log',
    desc: 'Every email tracked — who, when, what was written. Full search, filters and CSV export.',
    icon: <Target />, color: '#10B981', tag: 'Supabase',
    visual: (
      <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(16,185,129,.15)' }}>
        <div style={{ padding: '8px 12px', background: 'rgba(16,185,129,.08)', display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', fontSize: 10, fontWeight: 700, color: '#10B981', textTransform: 'uppercase', letterSpacing: '.06em' }}>
          <span>Business</span><span>Niche</span><span>Status</span>
        </div>
        {[
          { b: "John's Bakery", n: 'Bakery', s: '✓ Sent', c: '#06B6D4' },
          { b: "Sara's Salon", n: 'Salon', s: '💬 Replied', c: '#10B981' },
          { b: "Mike's Gym", n: 'Gym', s: '✓ Sent', c: '#06B6D4' },
          { b: "Rose Florist", n: 'Florist', s: '✓ Sent', c: '#06B6D4' },
        ].map((r, i) => (
          <div key={i} style={{ padding: '9px 12px', display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', fontSize: 12, borderTop: '1px solid rgba(16,185,129,.08)', alignItems: 'center' }}>
            <span style={{ fontWeight: 500, color: 'var(--text)' }}>{r.b}</span>
            <span style={{ color: '#64748B' }}>{r.n}</span>
            <span style={{ color: r.c, fontSize: 11, fontWeight: 600 }}>{r.s}</span>
          </div>
        ))}
      </div>
    ),
  },
]

// ─── DARK THEME ───────────────────────────────────────────────────
const D = {
  bg: '#060B14',
  bg2: '#0B1120',
  card: '#0D1526',
  border: 'rgba(99,102,241,0.12)',
  text: '#E2E8FD',
  muted: '#64748B',
  nav: 'rgba(6,11,20,0.85)',
}

// ─── LIGHT THEME ─────────────────────────────────────────────────
const L = {
  bg: '#FAF8FF',
  bg2: '#F2F3FF',
  card: '#FFFFFF',
  border: '#E2E8F0',
  text: '#131B2E',
  muted: '#64748B',
  nav: 'rgba(250,248,255,0.90)',
}

// ─── CSS ──────────────────────────────────────────────────────────
function CSS(dark) {
  return `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500&display=swap');
  *{margin:0;padding:0;box-sizing:border-box}
  html{scroll-behavior:smooth}
  a{text-decoration:none;color:inherit}

  .root{
    font-family:'Plus Jakarta Sans',sans-serif;
    background:var(--bg);color:var(--text);
    min-height:100vh;transition:background .3s,color .3s;
    -webkit-font-smoothing:antialiased;
  }

  /* ── ANIMATIONS ── */
  @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-33.33%)}}
  @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
  @keyframes floatR{0%,100%{transform:translateY(0) rotate(1deg)}50%{transform:translateY(-8px) rotate(-1deg)}}
  @keyframes pulse-ring{0%{transform:scale(1);opacity:1}70%{transform:scale(1.8);opacity:0}100%{transform:scale(1);opacity:0}}
  @keyframes shimmer{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
  @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
  @keyframes orbFloat{0%,100%{transform:translate(0,0) scale(1)}33%{transform:translate(20px,-15px) scale(1.05)}66%{transform:translate(-10px,20px) scale(.95)}}
  @keyframes rowGlow{0%,100%{background:transparent}50%{background:rgba(99,102,241,.07)}}
  @keyframes progFill{from{width:0}to{width:46%}}

  /* ── NAV ── */
  .nav{
    position:sticky;top:0;z-index:200;
    backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
    background:var(--nav);
    border-bottom:1px solid var(--border);
  }
  .nav-inner{
    max-width:1280px;margin:0 auto;
    height:62px;padding:0 24px;
    display:flex;align-items:center;justify-content:space-between;gap:16px;
  }
  .logo{display:flex;align-items:center;gap:10px;flex-shrink:0}
  .logo-icon{
    width:32px;height:32px;border-radius:8px;
    background:linear-gradient(135deg,#6366F1,#06B6D4);
    display:flex;align-items:center;justify-content:center;
    color:#fff;box-shadow:0 0 16px rgba(99,102,241,.45);
  }
  .logo-text{font-size:18px;font-weight:800;letter-spacing:-.03em;color:var(--text)}
  .nav-links{display:flex;gap:28px}
  .nav-a{font-size:14px;font-weight:500;color:var(--muted);transition:color .15s}
  .nav-a:hover{color:var(--text)}
  .nav-right{display:flex;align-items:center;gap:10px}
  .theme-btn{
    width:34px;height:34px;border-radius:8px;
    border:1px solid var(--border);background:var(--card);
    color:var(--muted);cursor:pointer;
    display:flex;align-items:center;justify-content:center;
    transition:all .15s;
  }
  .theme-btn:hover{color:var(--text);border-color:#6366F1}
  .btn-ghost{
    font-size:14px;font-weight:500;color:var(--muted);
    padding:8px 16px;border-radius:8px;
    border:1px solid var(--border);background:var(--card);
    cursor:pointer;transition:all .15s;font-family:inherit;
    display:inline-flex;align-items:center;gap:6px;
  }
  .btn-ghost:hover{color:var(--text);border-color:#6366F1}
  .btn-cta{
    display:inline-flex;align-items:center;gap:8px;
    font-size:14px;font-weight:700;color:#fff;
    padding:10px 20px;border-radius:8px;border:none;cursor:pointer;
    background:linear-gradient(135deg,#4F46E5,#7C3AED);
    box-shadow:0 0 20px rgba(99,102,241,.4),inset 0 1px 0 rgba(255,255,255,.15);
    transition:all .15s;font-family:inherit;
  }
  .btn-cta:hover{transform:translateY(-1px);box-shadow:0 0 32px rgba(99,102,241,.6),inset 0 1px 0 rgba(255,255,255,.15)}
  .btn-cta:active{transform:scale(.98)}
  .btn-cta-lg{padding:14px 28px;font-size:15px;border-radius:10px}
  .w100{width:100%;justify-content:center}
  .mobile-menu-btn{
    display:none;padding:8px;border-radius:8px;
    border:1px solid var(--border);background:var(--card);
    color:var(--text);cursor:pointer;
  }
  .mobile-menu{
    padding:16px 24px 20px;
    border-top:1px solid var(--border);
    display:flex;flex-direction:column;gap:4px;
    background:var(--nav);
  }
  .mobile-a{
    font-size:15px;font-weight:500;color:var(--muted);
    padding:12px 0;border-bottom:1px solid var(--border);
    transition:color .15s;
  }
  .mobile-a:hover{color:var(--text)}

  /* ── TICKER ── */
  .ticker-bar{
    overflow:hidden;
    border-bottom:1px solid var(--border);
    background:${dark ? 'rgba(99,102,241,.06)' : 'rgba(99,102,241,.04)'};
    padding:8px 0;
  }
  .ticker-track{
    display:flex;width:max-content;
    animation:ticker 32s linear infinite;
  }
  .ticker-track:hover{animation-play-state:paused}
  .ticker-inner{display:flex}
  .ticker-item{
    display:inline-flex;align-items:center;gap:8px;
    padding:0 24px;font-size:12px;font-weight:500;
    color:var(--muted);white-space:nowrap;
  }
  .ticker-dot{
    width:5px;height:5px;border-radius:50%;
    background:#6366F1;opacity:.6;flex-shrink:0;
  }

  /* ── HERO ── */
  .hero{
    position:relative;overflow:hidden;
    padding:60px 24px 0;
    min-height:100vh;
    display:flex;flex-direction:column;align-items:center;
    max-width:1280px;margin:0 auto;
  }
  .orb{position:fixed;border-radius:50%;filter:blur(90px);pointer-events:none;z-index:0;animation:orbFloat 12s ease-in-out infinite}
  .orb1{
    width:600px;height:600px;top:-100px;right:-100px;
    background:${dark ? 'radial-gradient(circle,rgba(99,102,241,.18) 0%,transparent 70%)' : 'radial-gradient(circle,rgba(99,102,241,.1) 0%,transparent 70%)'};
  }
  .orb2{
    width:500px;height:500px;bottom:0;left:-150px;
    background:${dark ? 'radial-gradient(circle,rgba(6,182,212,.12) 0%,transparent 70%)' : 'radial-gradient(circle,rgba(6,182,212,.07) 0%,transparent 70%)'};
    animation-delay:-5s;animation-duration:15s;
  }
  .orb3{
    width:400px;height:400px;top:40%;left:40%;
    background:${dark ? 'radial-gradient(circle,rgba(139,92,246,.1) 0%,transparent 70%)' : 'radial-gradient(circle,rgba(139,92,246,.06) 0%,transparent 70%)'};
    animation-delay:-8s;
  }
  .hero-content{
    position:relative;z-index:1;
    text-align:center;max-width:760px;width:100%;
    animation:fadeUp .6s ease both;
  }
  .hero-badge{
    display:inline-flex;align-items:center;gap:7px;
    padding:6px 16px;border-radius:999px;
    font-size:12px;font-weight:700;
    letter-spacing:.03em;text-transform:uppercase;
    border:1px solid rgba(99,102,241,.3);
    background:${dark ? 'rgba(99,102,241,.12)' : 'rgba(99,102,241,.07)'};
    color:#818CF8;margin-bottom:28px;
    box-shadow:0 0 20px rgba(99,102,241,.2);
  }
  .pulse-dot{
    width:8px;height:8px;border-radius:50%;
    background:#10B981;position:relative;flex-shrink:0;
  }
  .pulse-dot::after{
    content:'';position:absolute;inset:-3px;
    border-radius:50%;border:2px solid #10B981;
    animation:pulse-ring 2s ease infinite;
  }
  .hero-h1{
    font-size:clamp(44px,7vw,76px);
    font-weight:800;line-height:1.05;
    letter-spacing:-.04em;color:var(--text);
    margin-bottom:22px;
  }
  .neon-text{
    background:linear-gradient(135deg,#6366F1 0%,#8B5CF6 40%,#06B6D4 100%);
    -webkit-background-clip:text;-webkit-text-fill-color:transparent;
    background-clip:text;background-size:200% auto;
    animation:shimmer 4s ease infinite;
    display:inline;
  }
  .hero-sub{
    font-size:clamp(16px,2vw,19px);line-height:1.65;
    color:var(--muted);max-width:580px;margin:0 auto 36px;
  }
  .hero-ctas{
    display:flex;flex-wrap:wrap;gap:12px;
    justify-content:center;margin-bottom:36px;
  }
  .btn-play{
    display:inline-flex;align-items:center;gap:10px;
    font-size:14px;font-weight:600;color:var(--muted);
    padding:12px 20px;border-radius:8px;cursor:pointer;
    border:1px solid var(--border);background:var(--card);
    transition:all .15s;font-family:inherit;
  }
  .btn-play:hover{color:var(--text);border-color:#6366F1}
  .play-icon{
    width:28px;height:28px;border-radius:50%;
    background:linear-gradient(135deg,#6366F1,#8B5CF6);
    display:flex;align-items:center;justify-content:center;
    color:#fff;flex-shrink:0;
  }
  .social-proof{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}
  .avatar-stack{display:flex}
  .avatar{
    width:30px;height:30px;border-radius:50%;
    display:flex;align-items:center;justify-content:center;
    color:#fff;font-weight:700;font-size:12px;
    border:2px solid var(--bg);flex-shrink:0;
  }
  .stars{display:flex;align-items:center;gap:4px}
  .proof-text{font-size:13px;color:var(--muted);font-weight:500;margin-left:4px}

  /* ── DASHBOARD ── */
  .dashboard-wrap{
    position:relative;z-index:1;
    width:100%;max-width:900px;
    margin:40px auto 0;
    animation:fadeUp .8s .2s ease both;
  }
  .float-badge{
    position:absolute;z-index:10;
    display:flex;align-items:center;gap:8px;
    padding:10px 14px;border-radius:12px;
    font-size:12px;font-weight:600;
    backdrop-filter:blur(12px);
    animation:float 5s ease-in-out infinite;
    white-space:nowrap;
  }
  .float-top-left{
    top:-16px;left:20px;
    background:${dark ? 'rgba(16,185,129,.15)' : 'rgba(16,185,129,.1)'};
    border:1px solid rgba(16,185,129,.3);color:#10B981;
  }
  .float-bottom-right{
    bottom:40px;right:20px;
    background:${dark ? 'rgba(99,102,241,.15)' : 'rgba(99,102,241,.1)'};
    border:1px solid rgba(99,102,241,.3);
    display:flex;flex-direction:column;gap:1px;
    animation:floatR 6s ease-in-out infinite;
  }
  .dash-window{
    border-radius:16px;overflow:hidden;
    border:1px solid ${dark ? 'rgba(99,102,241,.25)' : 'rgba(99,102,241,.15)'};
    background:${dark ? '#0D1526' : '#FFFFFF'};
    box-shadow:${dark
      ? '0 0 0 1px rgba(99,102,241,.1), 0 40px 80px rgba(0,0,0,.5), 0 0 80px rgba(99,102,241,.15)'
      : '0 40px 80px rgba(15,23,42,.12), 0 0 0 1px rgba(99,102,241,.08)'};
  }
  .dash-chrome{
    display:flex;align-items:center;gap:8px;
    padding:12px 16px;
    border-bottom:1px solid ${dark ? 'rgba(99,102,241,.12)' : '#E2E8F0'};
    background:${dark ? 'rgba(6,11,20,.8)' : '#F8FAFC'};
  }
  .chrome-dot{width:11px;height:11px;border-radius:50%;flex-shrink:0}
  .chrome-url{
    font-family:'JetBrains Mono',monospace;
    font-size:12px;color:var(--muted);margin-left:6px;
    background:${dark ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'};
    padding:3px 10px;border-radius:5px;
  }
  .dash-live{
    margin-left:auto;display:flex;align-items:center;gap:5px;
    font-size:11px;font-weight:600;color:#10B981;
  }
  .dash-body{display:flex;min-height:320px}
  .dash-sidebar{
    width:48px;flex-shrink:0;
    border-right:1px solid ${dark ? 'rgba(99,102,241,.1)' : '#E2E8F0'};
    display:flex;flex-direction:column;align-items:center;
    padding:14px 0;gap:10px;
    background:${dark ? 'rgba(6,11,20,.5)' : '#FAFAFA'};
  }
  .dash-logo{
    width:32px;height:32px;border-radius:8px;
    background:linear-gradient(135deg,#6366F1,#06B6D4);
    display:flex;align-items:center;justify-content:center;
    color:#fff;margin-bottom:4px;
  }
  .dash-nav-item{
    width:32px;height:32px;border-radius:8px;
    display:flex;align-items:center;justify-content:center;
    font-size:14px;cursor:pointer;transition:all .15s;
    color:var(--muted);
  }
  .dash-nav-item.active{background:rgba(99,102,241,.2);color:#6366F1}
  .dash-main{flex:1;padding:14px;overflow:hidden}
  .dash-greeting{
    display:flex;align-items:center;justify-content:space-between;
    margin-bottom:12px;
  }
  .dash-greeting-text{font-size:13px;font-weight:600;color:var(--text)}
  .dash-new-campaign{
    font-size:11px;font-weight:700;color:#6366F1;
    padding:5px 10px;border-radius:6px;
    background:rgba(99,102,241,.12);border:1px solid rgba(99,102,241,.2);
    cursor:pointer;
  }
  .dash-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}
  .dash-stat-card{
    padding:10px;border-radius:10px;
    background:${dark ? 'rgba(255,255,255,.04)' : '#F8FAFC'};
    border:1px solid ${dark ? 'rgba(99,102,241,.1)' : '#E2E8F0'};
  }
  .dash-stat-icon{font-size:14px;margin-bottom:4px}
  .dash-stat-val{font-size:16px;font-weight:700;line-height:1.2}
  .dash-stat-label{font-size:10px;color:var(--muted);font-weight:500;margin-top:2px}
  .dash-table{
    border-radius:8px;overflow:hidden;
    border:1px solid ${dark ? 'rgba(99,102,241,.1)' : '#E2E8F0'};
    margin-bottom:12px;
  }
  .dash-table-header{
    display:grid;grid-template-columns:2fr 1fr 1fr;
    padding:7px 12px;
    background:${dark ? 'rgba(99,102,241,.08)' : '#F1F5F9'};
    font-size:10px;font-weight:700;
    color:var(--muted);text-transform:uppercase;letter-spacing:.06em;
  }
  .dash-row{
    display:grid;grid-template-columns:2fr 1fr 1fr;
    padding:8px 12px;align-items:center;
    border-top:1px solid ${dark ? 'rgba(99,102,241,.06)' : '#F1F5F9'};
    transition:background .3s;
  }
  .dash-row-active{animation:rowGlow 2s ease infinite}
  .dash-row-biz{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:500;color:var(--text)}
  .dash-row-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dash-row-niche{font-size:12px;color:var(--muted)}
  .dash-status{
    font-size:11px;font-weight:600;
    padding:3px 8px;border-radius:999px;
    border:1px solid;width:fit-content;
  }
  .dash-progress-wrap{}
  .dash-progress-labels{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-bottom:5px}
  .dash-progress-bar{
    height:5px;border-radius:999px;
    background:${dark ? 'rgba(99,102,241,.12)' : '#E2E8F0'};
    overflow:hidden;
  }
  .dash-progress-fill{
    height:100%;border-radius:999px;
    background:linear-gradient(90deg,#6366F1,#8B5CF6);
    animation:progFill 2s ease both;
  }

  /* ── STATS ── */
  .stats-section{
    border-top:1px solid var(--border);
    padding:48px 24px;
    background:${dark ? 'rgba(99,102,241,.04)' : 'rgba(99,102,241,.02)'};
  }
  .stats-grid{
    max-width:1280px;margin:0 auto;
    display:grid;grid-template-columns:repeat(4,1fr);gap:24px;
  }
  .stat-block{text-align:center;padding:20px}
  .stat-num{
    font-size:clamp(28px,4vw,44px);font-weight:800;
    letter-spacing:-.03em;line-height:1;margin-bottom:8px;
    font-variant-numeric:tabular-nums;
  }
  .stat-label-text{font-size:14px;color:var(--muted);font-weight:500}

  /* ── SECTIONS ── */
  .section{padding:80px 24px}
  .section-inner{max-width:1280px;margin:0 auto}
  .section-header{text-align:center;margin-bottom:56px}
  .section-tag{
    display:inline-flex;align-items:center;gap:6px;
    font-size:12px;font-weight:700;letter-spacing:.06em;
    text-transform:uppercase;color:#6366F1;
    margin-bottom:16px;
  }
  .section-h2{
    font-size:clamp(28px,4vw,46px);font-weight:800;
    letter-spacing:-.03em;color:var(--text);line-height:1.15;
    margin-bottom:14px;
  }
  .section-sub{font-size:16px;color:var(--muted);max-width:480px;margin:0 auto;line-height:1.7}

  /* ── STEPS ── */
  .steps-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
  .step-card{
    padding:28px;border-radius:16px;
    background:var(--card);border:1px solid var(--border);
    transition:all .2s ease;position:relative;overflow:hidden;
  }
  .step-card::before{
    content:'';position:absolute;inset:0;
    background:linear-gradient(135deg,rgba(99,102,241,.04),transparent);
    opacity:0;transition:opacity .2s;
  }
  .step-card:hover::before{opacity:1}
  .step-card:hover{transform:translateY(-4px);border-color:rgba(99,102,241,.25);box-shadow:0 20px 40px rgba(0,0,0,.1)}
  .step-num{font-size:12px;font-weight:800;letter-spacing:.06em;margin-bottom:14px}
  .step-icon-wrap{
    width:48px;height:48px;border-radius:12px;
    display:flex;align-items:center;justify-content:center;
    border:1px solid;margin-bottom:16px;
    box-shadow:0 0 24px var(--glow,rgba(99,102,241,.2));
  }
  .step-title{font-size:17px;font-weight:700;color:var(--text);margin-bottom:10px;line-height:1.35}
  .step-desc{font-size:14px;color:var(--muted);line-height:1.7;margin-bottom:16px}
  .step-list{list-style:none;margin-bottom:16px;display:flex;flex-direction:column;gap:7px}
  .step-li{display:flex;align-items:center;gap:7px;font-size:13px;color:var(--muted)}
  .code-tag{
    font-family:'JetBrains Mono',monospace;
    font-size:11px;font-weight:500;
    padding:4px 10px;border-radius:5px;
    border:1px solid;display:inline-block;
  }

  /* ── FEATURES ── */
  .features-layout{display:grid;grid-template-columns:360px 1fr;gap:32px;align-items:start}
  .features-list{display:flex;flex-direction:column;gap:4px}
  .feature-item{
    display:flex;align-items:flex-start;gap:12px;
    padding:14px 16px;border-radius:10px;
    cursor:pointer;transition:all .15s;
    border:1px solid transparent;position:relative;
  }
  .feature-item:hover{background:${dark ? 'rgba(99,102,241,.06)' : 'rgba(99,102,241,.04)'}}
  .feature-item-active{
    background:${dark ? 'rgba(99,102,241,.08)' : 'rgba(99,102,241,.05)'};
    border-color:${dark ? 'rgba(99,102,241,.2)' : 'rgba(99,102,241,.15)'};
  }
  .feature-icon-sm{
    width:36px;height:36px;border-radius:9px;
    display:flex;align-items:center;justify-content:center;
    flex-shrink:0;
  }
  .feature-title{font-size:14px;font-weight:600;color:var(--text);margin-bottom:2px}
  .feature-desc-sm{font-size:13px;color:var(--muted);line-height:1.6;margin-top:6px}
  .feature-active-dot{
    position:absolute;right:14px;top:50%;transform:translateY(-50%);
    width:6px;height:6px;border-radius:50%;
  }
  .feature-visual{position:sticky;top:80px}
  .feature-card-big{
    border-radius:16px;overflow:hidden;
    background:var(--card);border:1px solid;
    animation:fadeUp .3s ease both;
  }
  .feature-card-header{
    padding:12px 16px;border-bottom:1px solid;
    background:${dark ? 'rgba(6,11,20,.5)' : '#F8FAFC'};
  }
  .feature-card-tag{
    font-family:'JetBrains Mono',monospace;
    font-size:11px;font-weight:500;
    padding:3px 10px;border-radius:5px;
  }
  .feature-card-body{padding:20px}

  /* ── PRICING ── */
  .pricing-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;max-width:960px;margin:0 auto}
  .plan-card{
    padding:28px;border-radius:18px;
    background:var(--card);border:1px solid var(--border);
    transition:all .2s ease;position:relative;
  }
  .plan-card:hover{transform:translateY(-4px)}
  .plan-popular{
    background:linear-gradient(145deg,#4338CA,#6D28D9);
    border-color:transparent;
    box-shadow:0 0 60px rgba(99,102,241,.4),0 20px 40px rgba(99,102,241,.2);
  }
  .popular-badge{
    position:absolute;top:-12px;left:50%;transform:translateX(-50%);
    background:linear-gradient(135deg,#F59E0B,#EF4444);
    color:#fff;font-size:11px;font-weight:800;
    padding:4px 14px;border-radius:999px;
    display:flex;align-items:center;gap:5px;white-space:nowrap;
    letter-spacing:.03em;text-transform:uppercase;
  }
  .plan-name{font-size:13px;font-weight:600;color:var(--muted);margin-bottom:10px}
  .plan-popular .plan-name{color:rgba(255,255,255,.7)}
  .plan-price{display:flex;align-items:baseline;gap:3px;margin-bottom:6px}
  .plan-amount{font-size:40px;font-weight:800;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
  .plan-period{font-size:15px;color:var(--muted)}
  .plan-popular .plan-period{color:rgba(255,255,255,.6)}
  .plan-desc{font-size:13px;color:var(--muted);line-height:1.5;margin-bottom:18px}
  .plan-popular .plan-desc{color:rgba(255,255,255,.65)}
  .plan-divider{height:1px;background:var(--border);margin-bottom:18px}
  .plan-popular .plan-divider{background:rgba(255,255,255,.15)}
  .plan-features{list-style:none;display:flex;flex-direction:column;gap:10px;margin-bottom:24px}
  .plan-feature{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted)}
  .plan-popular .plan-feature{color:rgba(255,255,255,.8)}
  .check-icon{display:flex;flex-shrink:0}
  .plan-cta{
    display:flex;align-items:center;justify-content:center;
    width:100%;padding:12px;border-radius:10px;
    font-size:14px;font-weight:700;cursor:pointer;
    background:linear-gradient(135deg,#6366F1,#8B5CF6);color:#fff;
    border:none;transition:all .15s;font-family:inherit;
    box-shadow:0 0 20px rgba(99,102,241,.3);
  }
  .plan-cta:hover{transform:translateY(-1px);box-shadow:0 0 30px rgba(99,102,241,.5)}
  .plan-cta-popular{background:#fff;color:#4338CA;box-shadow:0 4px 16px rgba(0,0,0,.2)}
  .plan-cta-popular:hover{box-shadow:0 8px 24px rgba(0,0,0,.25)}
  .pricing-note{text-align:center;font-size:13px;color:var(--muted);margin-top:20px}

  /* ── TESTIMONIAL ── */
  .testimonial-card{
    max-width:720px;margin:0 auto;
    padding:48px;border-radius:20px;
    background:${dark ? 'linear-gradient(145deg,rgba(99,102,241,.1),rgba(139,92,246,.07))' : 'linear-gradient(145deg,rgba(99,102,241,.06),rgba(139,92,246,.04))'};
    border:1px solid ${dark ? 'rgba(99,102,241,.2)' : 'rgba(99,102,241,.12)'};
    box-shadow:${dark ? '0 0 60px rgba(99,102,241,.1)' : 'none'};
    text-align:center;
  }
  .quote-mark{font-size:56px;color:#6366F1;opacity:.4;line-height:1;margin-bottom:12px;font-family:Georgia,serif}
  .quote-text{font-size:clamp(16px,2.5vw,20px);font-weight:500;line-height:1.65;color:var(--text);margin-bottom:28px;letter-spacing:-.01em}
  .quote-author{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}
  .quote-avatar{
    width:44px;height:44px;border-radius:50%;
    background:linear-gradient(135deg,#6366F1,#8B5CF6);
    display:flex;align-items:center;justify-content:center;
    color:#fff;font-weight:800;font-size:17px;flex-shrink:0;
  }
  .quote-name{font-size:14px;font-weight:700;color:var(--text)}
  .quote-role{font-size:13px;color:var(--muted);text-align:left}
  .quote-stars{display:flex;gap:2px;margin-left:auto}

  /* ── CTA ── */
  .cta-section{
    padding:100px 24px;text-align:center;
    position:relative;overflow:hidden;
    border-top:1px solid var(--border);
  }
  .cta-orb{
    position:absolute;top:50%;left:50%;
    transform:translate(-50%,-50%);
    width:700px;height:500px;border-radius:50%;
    background:${dark ? 'radial-gradient(circle,rgba(99,102,241,.15) 0%,transparent 70%)' : 'radial-gradient(circle,rgba(99,102,241,.08) 0%,transparent 70%)'};
    filter:blur(60px);pointer-events:none;
  }
  .cta-inner{position:relative;z-index:1;max-width:1280px;margin:0 auto}
  .cta-badge{
    display:inline-flex;align-items:center;gap:6px;
    font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;
    color:#10B981;background:rgba(16,185,129,.1);
    border:1px solid rgba(16,185,129,.25);
    padding:6px 14px;border-radius:999px;margin-bottom:28px;
  }
  .cta-h2{font-size:clamp(32px,5vw,56px);font-weight:800;letter-spacing:-.04em;color:var(--text);margin-bottom:16px;line-height:1.1}
  .cta-sub{font-size:17px;color:var(--muted);max-width:460px;margin:0 auto 36px;line-height:1.7}
  .cta-buttons{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-bottom:28px}
  .btn-ghost-lg{
    display:inline-flex;align-items:center;gap:6px;
    padding:14px 24px;border-radius:10px;
    font-size:15px;font-weight:600;color:var(--muted);
    border:1px solid var(--border);background:var(--card);
    cursor:pointer;transition:all .15s;font-family:inherit;
  }
  .btn-ghost-lg:hover{color:var(--text);border-color:#6366F1}
  .cta-features{display:flex;flex-wrap:wrap;justify-content:center;gap:20px}
  .cta-feature{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted);font-weight:500}

  /* ── FOOTER ── */
  .footer{border-top:1px solid var(--border);padding:56px 24px 32px}
  .footer-inner{max-width:1280px;margin:0 auto}
  .footer-grid{display:grid;grid-template-columns:1.8fr 1fr 1fr 1fr;gap:40px;margin-bottom:40px}
  .footer-brand{}
  .footer-desc{font-size:14px;color:var(--muted);line-height:1.7;max-width:260px;margin-top:4px}
  .footer-col{}
  .footer-col-title{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text);margin-bottom:14px}
  .footer-link{display:block;font-size:14px;color:var(--muted);margin-bottom:10px;transition:color .15s}
  .footer-link:hover{color:#6366F1}
  .footer-bottom{border-top:1px solid var(--border);padding-top:24px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
  .footer-copy{font-size:13px;color:var(--muted)}
  .footer-legal{display:flex;gap:20px}
  .footer-legal-link{font-size:13px;color:var(--muted);transition:color .15s}
  .footer-legal-link:hover{color:#6366F1}

  /* ── RESPONSIVE ── */
  .hide-sm{display:flex}
  .show-sm{display:none}
  .hide-xs{display:block}

  @media(max-width:1024px){
    .features-layout{grid-template-columns:1fr}
    .feature-visual{position:static}
    .footer-grid{grid-template-columns:1fr 1fr}
  }

  @media(max-width:768px){
    .hide-sm{display:none!important}
    .show-sm{display:flex!important}
    .nav-links{display:none}
    .steps-grid{grid-template-columns:1fr}
    .pricing-grid{grid-template-columns:1fr}
    .stats-grid{grid-template-columns:repeat(2,1fr)}
    .dash-stats{grid-template-columns:repeat(2,1fr)}
    .hero{padding-top:40px}
    .section{padding:60px 20px}
    .testimonial-card{padding:28px 20px}
    .cta-section{padding:72px 20px}
    .footer-grid{grid-template-columns:1fr 1fr}
    .quote-stars{margin-left:0}
    .float-badge{font-size:11px;padding:8px 11px}
    .hide-xs{display:none}
  }

  @media(max-width:480px){
    .stats-grid{grid-template-columns:1fr 1fr}
    .hero-ctas{flex-direction:column;align-items:stretch}
    .btn-cta-lg,.btn-play{justify-content:center;width:100%}
    .cta-buttons{flex-direction:column;align-items:stretch}
    .btn-cta-lg,.btn-ghost-lg{justify-content:center}
    .footer-grid{grid-template-columns:1fr}
    .dash-stats{grid-template-columns:repeat(2,1fr)}
  }
  `
}

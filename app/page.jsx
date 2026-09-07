'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'

export default function LandingPage() {
  const [dark, setDark] = useState(true)
  const [count, setCount] = useState({ emails: 0, businesses: 0, replies: 0 })
  const [menuOpen, setMenuOpen] = useState(false)
  const heroRef = useRef(null)

  // Animated counters
  useEffect(() => {
    const targets = { emails: 48250, businesses: 12400, replies: 3180 }
    const duration = 2000
    const steps = 60
    const interval = duration / steps
    let step = 0
    const timer = setInterval(() => {
      step++
      const progress = step / steps
      const ease = 1 - Math.pow(1 - progress, 3)
      setCount({
        emails: Math.floor(targets.emails * ease),
        businesses: Math.floor(targets.businesses * ease),
        replies: Math.floor(targets.replies * ease),
      })
      if (step >= steps) clearInterval(timer)
    }, interval)
    return () => clearInterval(timer)
  }, [])

  const t = dark ? themes.dark : themes.light

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap');
        *{margin:0;padding:0;box-sizing:border-box}
        html{scroll-behavior:smooth}
        body{font-family:'Plus Jakarta Sans',sans-serif;-webkit-font-smoothing:antialiased}
        a{text-decoration:none;color:inherit}
        .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}

        /* Animated gradient orbs */
        @keyframes float1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(30px,-20px) scale(1.05)}}
        @keyframes float2{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-20px,30px) scale(0.95)}}
        @keyframes float3{0%,100%{transform:translate(0,0)}50%{transform:translate(20px,20px)}}
        @keyframes shimmer{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
        @keyframes pulse-ring{0%{transform:scale(0.95);opacity:1}70%{transform:scale(1.1);opacity:0.4}100%{transform:scale(0.95);opacity:0}}
        @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}

        .orb1{animation:float1 8s ease-in-out infinite}
        .orb2{animation:float2 10s ease-in-out infinite}
        .orb3{animation:float3 7s ease-in-out infinite}

        .gradient-text{
          background:linear-gradient(135deg,#6366F1 0%,#8B5CF6 40%,#06B6D4 100%);
          -webkit-background-clip:text;-webkit-text-fill-color:transparent;
          background-clip:text;background-size:200% auto;
          animation:shimmer 4s ease infinite;
        }
        .gradient-text-amber{
          background:linear-gradient(135deg,#F59E0B 0%,#EF4444 60%,#EC4899 100%);
          -webkit-background-clip:text;-webkit-text-fill-color:transparent;
          background-clip:text;
        }
        .ticker-wrap{overflow:hidden;width:100%}
        .ticker{display:flex;width:max-content;animation:ticker 28s linear infinite}
        .ticker:hover{animation-play-state:paused}

        .hero-card{
          transition:transform .2s ease,border-color .2s ease;
        }
        .hero-card:hover{transform:translateY(-2px)}

        .btn-primary{
          background:linear-gradient(135deg,#6366F1,#8B5CF6);
          color:#fff;border:none;border-radius:8px;
          padding:12px 24px;font-size:14px;font-weight:600;
          cursor:pointer;display:inline-flex;align-items:center;gap:8px;
          transition:all .15s ease;font-family:inherit;
          box-shadow:0 0 20px rgba(99,102,241,.35);
        }
        .btn-primary:hover{transform:translateY(-1px);box-shadow:0 0 32px rgba(99,102,241,.5)}
        .btn-primary:active{transform:scale(.98)}

        .btn-secondary{
          background:transparent;border-radius:8px;
          padding:11px 24px;font-size:14px;font-weight:500;
          cursor:pointer;display:inline-flex;align-items:center;gap:8px;
          transition:all .15s ease;font-family:inherit;
        }

        .feature-card{
          border-radius:16px;padding:24px;
          transition:all .2s ease;cursor:default;
          position:relative;overflow:hidden;
        }
        .feature-card::before{
          content:'';position:absolute;inset:0;border-radius:16px;
          background:linear-gradient(135deg,rgba(99,102,241,.06),transparent);
          opacity:0;transition:opacity .2s ease;
        }
        .feature-card:hover::before{opacity:1}
        .feature-card:hover{transform:translateY(-3px)}

        .step-dot{
          width:10px;height:10px;border-radius:50%;
          background:#6366F1;flex-shrink:0;
          box-shadow:0 0 0 3px rgba(99,102,241,.2),0 0 12px rgba(99,102,241,.4);
        }

        .pricing-card{
          border-radius:20px;padding:28px;
          transition:all .2s ease;
        }
        .pricing-card:hover{transform:translateY(-4px)}

        .pricing-popular{
          background:linear-gradient(135deg,#6366F1,#8B5CF6);
          color:#fff;
        }

        .nav-link{
          font-size:14px;font-weight:500;
          transition:opacity .15s ease;
          opacity:.7;
        }
        .nav-link:hover{opacity:1}

        .badge{
          display:inline-flex;align-items:center;gap:5px;
          padding:4px 12px;border-radius:999px;
          font-size:12px;font-weight:600;
          border:1px solid;
        }

        .stat-card{
          border-radius:14px;padding:20px 24px;
          transition:all .2s ease;
        }

        .testimonial-card{
          border-radius:16px;padding:24px;
        }

        .code-tag{
          font-family:'JetBrains Mono',monospace;
          font-size:12px;font-weight:500;
          padding:3px 8px;border-radius:5px;
          display:inline-block;
        }

        .section-label{
          font-size:12px;font-weight:600;letter-spacing:.06em;
          text-transform:uppercase;
          display:inline-flex;align-items:center;gap:6px;
          margin-bottom:12px;
        }

        .floating-badge{
          position:absolute;border-radius:12px;padding:10px 14px;
          display:flex;align-items:center;gap:8px;
          font-size:12px;font-weight:600;
          backdrop-filter:blur(8px);
          animation:float1 6s ease-in-out infinite;
        }

        .pulse{
          width:8px;height:8px;border-radius:50%;
          background:#10B981;position:relative;flex-shrink:0;
        }
        .pulse::after{
          content:'';position:absolute;inset:-3px;
          border-radius:50%;border:2px solid #10B981;
          animation:pulse-ring 2s ease infinite;
        }

        @media(max-width:768px){
          .hide-mobile{display:none!important}
          .stack-mobile{flex-direction:column!important}
          .full-mobile{width:100%!important}
          .grid-mobile{grid-template-columns:1fr!important}
          .center-mobile{text-align:center!important}
          h1{font-size:32px!important;line-height:40px!important}
          .hero-sub{font-size:15px!important}
        }
      `}</style>

      <div style={{ background: t.bg, color: t.text, minHeight: '100vh', transition: 'background .3s,color .3s' }}>
        <h2 className="sr-only">ColdE — AI powered cold email outreach that finds clients while you sleep</h2>

        {/* NAV */}
        <nav style={{
          position: 'sticky', top: 0, zIndex: 100,
          borderBottom: `1px solid ${t.border}`,
          backdropFilter: 'blur(12px)',
          background: t.navBg,
          padding: '0 max(24px, calc(50vw - 640px))',
        }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: 'linear-gradient(135deg,#6366F1,#06B6D4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 16px rgba(99,102,241,.4)',
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
              </div>
              <span style={{ fontFamily: "'Hanken Grotesk',sans-serif", fontSize: 17, fontWeight: 700, letterSpacing: '-.02em' }}>ColdE</span>
            </div>

            {/* Desktop nav */}
            <div className="hide-mobile" style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
              {['Features', 'How it works', 'Pricing', 'Blog'].map(l => (
                <a key={l} href={`#${l.toLowerCase().replace(/\s+/g,'-')}`} className="nav-link" style={{ color: t.text }}>
                  {l}
                </a>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Theme toggle */}
              <button
                onClick={() => setDark(!dark)}
                style={{
                  width: 36, height: 36, borderRadius: 8,
                  border: `1px solid ${t.border}`,
                  background: t.cardBg, cursor: 'pointer', color: t.textMuted,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all .15s', fontSize: 16,
                }}
              >
                {dark ? '☀️' : '🌙'}
              </button>
              <Link href="/login" className="hide-mobile" style={{
                fontSize: 14, fontWeight: 500, color: t.textMuted,
                padding: '8px 16px', borderRadius: 8,
                border: `1px solid ${t.border}`,
                background: t.cardBg,
                transition: 'all .15s',
              }}>
                Sign in
              </Link>
              <Link href="/signup" style={{
                fontSize: 14, fontWeight: 600, color: '#fff',
                padding: '9px 18px', borderRadius: 8,
                background: 'linear-gradient(135deg,#6366F1,#8B5CF6)',
                boxShadow: '0 0 16px rgba(99,102,241,.3)',
                transition: 'all .15s',
              }}>
                Start free →
              </Link>
            </div>
          </div>
        </nav>

        {/* TICKER */}
        <div style={{ background: dark ? 'rgba(99,102,241,.08)' : 'rgba(99,102,241,.04)', borderBottom: `1px solid ${t.border}`, padding: '9px 0', overflow: 'hidden' }}>
          <div className="ticker-wrap">
            <div className="ticker">
              {[...Array(2)].map((_, i) => (
                <span key={i} style={{ display: 'flex', gap: 0 }}>
                  {[
                    { icon: '🇬🇧', text: 'Bakery in London — emailed' },
                    { icon: '🇺🇸', text: 'Salon in New York — replied' },
                    { icon: '🇦🇺', text: 'Dentist in Sydney — opened' },
                    { icon: '🇨🇦', text: 'Gym in Toronto — contacted' },
                    { icon: '🇩🇪', text: 'Restaurant in Berlin — emailed' },
                    { icon: '🇸🇬', text: 'Hotel in Singapore — replied' },
                    { icon: '🇳🇿', text: 'Florist in Auckland — contacted' },
                    { icon: '🇦🇪', text: 'Spa in Dubai — emailed' },
                  ].map((item, j) => (
                    <span key={j} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      padding: '0 28px', fontSize: 12, fontWeight: 500,
                      color: t.textMuted, whiteSpace: 'nowrap',
                    }}>
                      <span>{item.icon}</span>
                      <span>{item.text}</span>
                      <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#6366F1', opacity: .5, flexShrink: 0 }} />
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* HERO */}
        <section ref={heroRef} style={{ padding: '80px max(24px, calc(50vw - 640px)) 60px', position: 'relative', overflow: 'hidden' }}>
          {/* Background orbs */}
          <div className="orb1" style={{
            position: 'absolute', top: -120, right: '10%', width: 500, height: 500,
            borderRadius: '50%', background: dark ? 'rgba(99,102,241,.12)' : 'rgba(99,102,241,.08)',
            filter: 'blur(80px)', pointerEvents: 'none',
          }} />
          <div className="orb2" style={{
            position: 'absolute', bottom: -80, left: '5%', width: 400, height: 400,
            borderRadius: '50%', background: dark ? 'rgba(6,182,212,.1)' : 'rgba(6,182,212,.07)',
            filter: 'blur(80px)', pointerEvents: 'none',
          }} />
          <div className="orb3" style={{
            position: 'absolute', top: '30%', left: '30%', width: 300, height: 300,
            borderRadius: '50%', background: dark ? 'rgba(139,92,246,.08)' : 'rgba(139,92,246,.05)',
            filter: 'blur(60px)', pointerEvents: 'none',
          }} />

          <div style={{ maxWidth: 1280, margin: '0 auto', position: 'relative', zIndex: 1 }}>

            {/* Badge */}
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <span className="badge" style={{
                background: dark ? 'rgba(99,102,241,.12)' : 'rgba(99,102,241,.08)',
                borderColor: dark ? 'rgba(99,102,241,.25)' : 'rgba(99,102,241,.2)',
                color: '#818CF8',
              }}>
                <span className="pulse" />
                AI-powered · 24/7 automated outreach
              </span>
            </div>

            {/* Headline */}
            <h1 style={{
              textAlign: 'center',
              fontFamily: "'Hanken Grotesk',sans-serif",
              fontSize: 52, fontWeight: 700, lineHeight: 1.1,
              letterSpacing: '-.03em', marginBottom: 20,
              color: t.text,
            }}>
              Find clients while<br />
              <span className="gradient-text">you sleep</span>
            </h1>

            <p className="hero-sub" style={{
              textAlign: 'center', fontSize: 17, lineHeight: 1.7,
              color: t.textMuted, maxWidth: 520, margin: '0 auto 36px',
            }}>
              ColdE finds businesses without websites, writes a personalized AI email for each one, and sends them automatically from your own inbox.
            </p>

            {/* CTAs */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 52 }}>
              <Link href="/signup" className="btn-primary">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                Start for free
              </Link>
              <button className="btn-secondary" style={{
                border: `1px solid ${t.border}`, color: t.text, background: t.cardBg,
              }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><polygon points="10 8 16 12 10 16 10 8" /></svg>
                See it in action
              </button>
            </div>

            {/* Live stats */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12,
              maxWidth: 700, margin: '0 auto 56px',
            }} className="grid-mobile">
              {[
                { label: 'Emails sent', value: count.emails.toLocaleString(), icon: '📧', color: '#6366F1' },
                { label: 'Businesses found', value: count.businesses.toLocaleString(), icon: '🏪', color: '#06B6D4' },
                { label: 'Replies received', value: count.replies.toLocaleString(), icon: '💬', color: '#10B981' },
              ].map(s => (
                <div key={s.label} className="stat-card" style={{
                  background: t.cardBg, border: `1px solid ${t.border}`,
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: 20, marginBottom: 4 }}>{s.icon}</div>
                  <div style={{
                    fontFamily: "'Hanken Grotesk',sans-serif",
                    fontSize: 26, fontWeight: 700, color: s.color,
                    fontVariantNumeric: 'tabular-nums', lineHeight: 1.2,
                  }}>
                    {s.value}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: t.textMuted, marginTop: 3 }}>
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Dashboard preview */}
            <div style={{
              maxWidth: 900, margin: '0 auto',
              borderRadius: 20,
              border: `1px solid ${dark ? 'rgba(99,102,241,.2)' : 'rgba(99,102,241,.15)'}`,
              overflow: 'hidden',
              background: t.previewBg,
              boxShadow: dark
                ? '0 0 80px rgba(99,102,241,.15), 0 32px 64px rgba(0,0,0,.4)'
                : '0 32px 64px rgba(15,23,42,.08), 0 0 0 1px rgba(99,102,241,.08)',
              position: 'relative',
            }}>
              {/* Window chrome */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '12px 16px',
                borderBottom: `1px solid ${t.border}`,
                background: t.previewHeader,
              }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FF5F57' }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FEBC2E' }} />
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#28C840' }} />
                <span style={{ fontSize: 12, color: t.textMuted, marginLeft: 8, fontFamily: 'monospace' }}>
                  colde.app/dashboard
                </span>
              </div>

              {/* Dashboard content */}
              <div style={{ padding: 20, display: 'flex', gap: 14 }}>
                {/* Mini sidebar */}
                <div style={{
                  width: 40, flexShrink: 0, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', gap: 14, paddingTop: 4,
                }} className="hide-mobile">
                  {['📊', '🎯', '📧', '📋', '⚙️'].map((icon, i) => (
                    <div key={i} style={{
                      width: 32, height: 32, borderRadius: 8,
                      background: i === 0 ? 'rgba(99,102,241,.2)' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                    }}>
                      {icon}
                    </div>
                  ))}
                </div>

                {/* Main area */}
                <div style={{ flex: 1 }}>
                  {/* Mini stat row */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 14 }} className="grid-mobile">
                    {[
                      { label: 'Total sent', val: '1,247', color: '#6366F1' },
                      { label: 'Today', val: '23/50', color: '#10B981' },
                      { label: 'Campaigns', val: '3', color: '#F59E0B' },
                      { label: 'Replies', val: '12', color: '#06B6D4' },
                    ].map(s => (
                      <div key={s.label} style={{
                        padding: '10px 12px', borderRadius: 10,
                        background: t.previewCard, border: `1px solid ${t.border}`,
                      }}>
                        <div style={{ fontSize: 10, color: t.textMuted, marginBottom: 3, fontWeight: 500 }}>{s.label}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: s.color, fontFamily: "'Hanken Grotesk',sans-serif" }}>{s.val}</div>
                      </div>
                    ))}
                  </div>

                  {/* Mini table */}
                  <div style={{
                    borderRadius: 10, border: `1px solid ${t.border}`,
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      padding: '8px 12px',
                      borderBottom: `1px solid ${t.border}`,
                      background: t.previewCard,
                      fontSize: 11, fontWeight: 600, color: t.textMuted,
                      display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr',
                      textTransform: 'uppercase', letterSpacing: '.04em',
                    }} className="hide-mobile">
                      <span>Business</span><span>Email</span><span>Niche</span><span>Status</span>
                    </div>
                    {[
                      { name: "John's Bakery", email: 'john@bakery.co.uk', niche: 'Bakery', status: 'Sent', ok: true },
                      { name: "Sara's Salon", email: 'info@sarasalon.com', niche: 'Salon', status: 'Replied', ok: true },
                      { name: "Mike's Gym", email: 'gym@mikefit.au', niche: 'Gym', status: 'Sent', ok: true },
                      { name: "Rose Florist", email: '—', niche: 'Florist', status: 'Failed', ok: false },
                    ].map((row, i) => (
                      <div key={i} style={{
                        padding: '9px 12px', fontSize: 12,
                        borderBottom: i < 3 ? `1px solid ${t.border}` : 'none',
                        display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr',
                        alignItems: 'center',
                        background: i % 2 === 0 ? 'transparent' : dark ? 'rgba(255,255,255,.01)' : 'rgba(0,0,0,.01)',
                      }} className="hide-mobile">
                        <span style={{ fontWeight: 500, color: t.text }}>{row.name}</span>
                        <span style={{ color: t.textMuted }}>{row.email}</span>
                        <span style={{
                          display: 'inline-flex', padding: '2px 8px', borderRadius: 999,
                          fontSize: 11, fontWeight: 600,
                          background: 'rgba(99,102,241,.1)', color: '#818CF8',
                          width: 'fit-content',
                        }}>{row.niche}</span>
                        <span style={{
                          display: 'inline-flex', padding: '2px 8px', borderRadius: 999,
                          fontSize: 11, fontWeight: 600, width: 'fit-content',
                          background: row.status === 'Replied'
                            ? 'rgba(16,185,129,.12)'
                            : row.status === 'Sent'
                              ? 'rgba(6,182,212,.12)'
                              : 'rgba(239,68,68,.12)',
                          color: row.status === 'Replied' ? '#10B981' : row.status === 'Sent' ? '#06B6D4' : '#EF4444',
                        }}>{row.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating badges */}
              <div className="floating-badge hide-mobile" style={{
                top: 80, right: 20,
                background: dark ? 'rgba(16,185,129,.15)' : 'rgba(16,185,129,.1)',
                border: '1px solid rgba(16,185,129,.25)',
                color: '#10B981',
              }}>
                <span className="pulse" />
                <span>Sara replied — interested!</span>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" style={{ padding: '80px max(24px, calc(50vw - 640px))', borderTop: `1px solid ${t.border}` }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 56 }}>
              <span className="section-label" style={{ color: '#6366F1' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
                How it works
              </span>
              <h2 style={{
                fontFamily: "'Hanken Grotesk',sans-serif",
                fontSize: 36, fontWeight: 700, letterSpacing: '-.025em',
                color: t.text, marginBottom: 12,
              }}>
                Three steps. Zero manual work.
              </h2>
              <p style={{ fontSize: 16, color: t.textMuted, maxWidth: 440, margin: '0 auto' }}>
                Set it up once. ColdE runs the entire pipeline automatically while you focus on closing deals.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }} className="grid-mobile">
              {[
                {
                  step: '01',
                  icon: '🔍',
                  title: 'Finds businesses without websites',
                  desc: 'ColdE scans Google Places for restaurants, salons, dentists — any niche — in any city and country, then filters the ones with no website.',
                  tag: 'Google Places API',
                  color: '#6366F1',
                  glow: 'rgba(99,102,241,.15)',
                },
                {
                  step: '02',
                  icon: '🤖',
                  title: 'AI writes a unique email per business',
                  desc: 'Gemini reads your briefing, your portfolio, and the business details — then writes a genuinely personal pitch. Not a template.',
                  tag: 'Gemini AI',
                  color: '#8B5CF6',
                  glow: 'rgba(139,92,246,.15)',
                },
                {
                  step: '03',
                  icon: '📨',
                  title: 'Sends from your own email address',
                  desc: 'Emails go from your inbox on a schedule you set. Replies land directly with you. ColdE disappears completely.',
                  tag: 'Your Gmail / SMTP',
                  color: '#06B6D4',
                  glow: 'rgba(6,182,212,.15)',
                },
              ].map((item) => (
                <div key={item.step} className="feature-card" style={{
                  background: t.cardBg,
                  border: `1px solid ${t.border}`,
                }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{
                      width: 48, height: 48, borderRadius: 12,
                      background: `${item.glow}`,
                      border: `1px solid ${item.color}30`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 22, marginBottom: 12,
                      boxShadow: `0 0 20px ${item.glow}`,
                    }}>
                      {item.icon}
                    </div>
                    <div style={{
                      fontSize: 11, fontWeight: 600, color: item.color,
                      letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 8,
                    }}>
                      Step {item.step}
                    </div>
                    <h3 style={{
                      fontFamily: "'Hanken Grotesk',sans-serif",
                      fontSize: 17, fontWeight: 600, color: t.text,
                      lineHeight: 1.4, marginBottom: 10,
                    }}>
                      {item.title}
                    </h3>
                    <p style={{ fontSize: 14, lineHeight: 1.7, color: t.textMuted }}>
                      {item.desc}
                    </p>
                  </div>
                  <span className="code-tag" style={{
                    background: dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.04)',
                    color: item.color, border: `1px solid ${item.color}25`,
                  }}>
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" style={{ padding: '80px max(24px, calc(50vw - 640px))', borderTop: `1px solid ${t.border}` }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }} className="grid-mobile">
              <div>
                <span className="section-label" style={{ color: '#06B6D4' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                  Features
                </span>
                <h2 style={{
                  fontFamily: "'Hanken Grotesk',sans-serif",
                  fontSize: 34, fontWeight: 700, letterSpacing: '-.025em',
                  color: t.text, marginBottom: 16, lineHeight: 1.25,
                }}>
                  Built for freelancers who<br />
                  <span className="gradient-text">don't want to chase clients</span>
                </h2>
                <p style={{ fontSize: 15, color: t.textMuted, lineHeight: 1.7, marginBottom: 28 }}>
                  Every detail is designed so you set it once and forget it. ColdE handles the prospecting, the writing, and the sending.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {[
                    { icon: '✅', text: 'Must include / must not include — tell AI exactly what to say' },
                    { icon: '🔗', text: 'Portfolio scanning — AI reads your work and references it in every email' },
                    { icon: '⏰', text: 'Smart scheduling — space emails naturally to avoid spam filters' },
                    { icon: '📋', text: 'Full email log — every email tracked with search and CSV export' },
                    { icon: '🌍', text: 'International targeting — UK, US, Canada, Australia and more' },
                    { icon: '🔒', text: 'Your identity — emails sent from your address, replies go to you' },
                  ].map((f) => (
                    <div key={f.text} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <span style={{ fontSize: 16, flexShrink: 0 }}>{f.icon}</span>
                      <p style={{ fontSize: 14, color: t.textMuted, lineHeight: 1.6 }}>{f.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Feature visual */}
              <div style={{ position: 'relative' }}>
                <div style={{
                  borderRadius: 20, border: `1px solid ${t.border}`,
                  background: t.cardBg, padding: 20, overflow: 'hidden',
                  boxShadow: dark ? '0 0 60px rgba(99,102,241,.1)' : '0 20px 40px rgba(15,23,42,.06)',
                }}>
                  <div style={{ marginBottom: 14 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: t.textMuted, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                      AI Campaign Briefing
                    </span>
                  </div>
                  {/* Must include / not include */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                    <div style={{ padding: 14, borderRadius: 10, border: '1px solid rgba(16,185,129,.2)', background: 'rgba(16,185,129,.06)' }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#10B981', marginBottom: 8 }}>✅ Must include</div>
                      {['Free mockup offer', 'Portfolio link', '5-day delivery'].map(t2 => (
                        <div key={t2} style={{ fontSize: 12, color: '#10B981', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 5, opacity: .8 }}>
                          <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#10B981', flexShrink: 0 }} />
                          {t2}
                        </div>
                      ))}
                    </div>
                    <div style={{ padding: 14, borderRadius: 10, border: '1px solid rgba(239,68,68,.2)', background: 'rgba(239,68,68,.06)' }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#EF4444', marginBottom: 8 }}>❌ Must not include</div>
                      {['Pricing details', 'Word "cheap"', 'Competitor names'].map(t2 => (
                        <div key={t2} style={{ fontSize: 12, color: '#EF4444', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 5, opacity: .8 }}>
                          <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#EF4444', flexShrink: 0 }} />
                          {t2}
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Generated email preview */}
                  <div style={{
                    padding: 14, borderRadius: 10,
                    border: `1px solid ${t.border}`,
                    background: dark ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.02)',
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#6366F1', marginBottom: 8 }}>🤖 AI Generated Email</div>
                    <div style={{ fontSize: 11, color: t.textMuted, lineHeight: 1.7 }}>
                      <div style={{ marginBottom: 4 }}><span style={{ color: t.text, fontWeight: 500 }}>Subject:</span> Quick question about John's Bakery</div>
                      <div style={{ color: t.textMuted }}>Hi John, I noticed your bakery doesn't have a website yet. I recently built a site for Dentora Clinic that helped them get 40% more bookings — I'd love to create a free mockup for your bakery...</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section id="pricing" style={{ padding: '80px max(24px, calc(50vw - 640px))', borderTop: `1px solid ${t.border}` }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 52 }}>
              <span className="section-label" style={{ color: '#8B5CF6' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
                Pricing
              </span>
              <h2 style={{
                fontFamily: "'Hanken Grotesk',sans-serif",
                fontSize: 36, fontWeight: 700, letterSpacing: '-.025em',
                color: t.text, marginBottom: 12,
              }}>
                One client pays for months of ColdE.
              </h2>
              <p style={{ fontSize: 16, color: t.textMuted, maxWidth: 400, margin: '0 auto' }}>
                Simple transparent pricing. Cancel anytime. No credit card to start.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, maxWidth: 900, margin: '0 auto' }} className="grid-mobile">
              {[
                {
                  name: 'Starter',
                  price: '$29',
                  period: '/month',
                  desc: 'For freelancers just getting started',
                  features: ['200 emails/month', '1 active campaign', 'AI email writing', 'Email log and CSV export', 'Portfolio link scanning'],
                  cta: 'Start free trial',
                  popular: false,
                },
                {
                  name: 'Growth',
                  price: '$59',
                  period: '/month',
                  desc: 'For agencies doing consistent outreach',
                  features: ['500 emails/month', '3 active campaigns', 'Everything in Starter', 'Follow-up emails', 'Priority support', 'Custom time windows'],
                  cta: 'Start free trial',
                  popular: true,
                },
                {
                  name: 'Pro',
                  price: '$99',
                  period: '/month',
                  desc: 'For serious growth operations',
                  features: ['1,500 emails/month', 'Unlimited campaigns', 'Everything in Growth', 'Auto reply detection', 'Bulk lead import', 'Dedicated support'],
                  cta: 'Start free trial',
                  popular: false,
                },
              ].map((plan) => (
                <div key={plan.name} className="pricing-card" style={plan.popular ? {
                  background: 'linear-gradient(145deg,#4F46E5,#7C3AED)',
                  boxShadow: '0 0 60px rgba(99,102,241,.35), 0 20px 40px rgba(99,102,241,.2)',
                  position: 'relative',
                } : {
                  background: t.cardBg,
                  border: `1px solid ${t.border}`,
                }}>
                  {plan.popular && (
                    <div style={{
                      position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                      background: 'linear-gradient(135deg,#F59E0B,#EF4444)',
                      color: '#fff', fontSize: 11, fontWeight: 700,
                      padding: '4px 14px', borderRadius: 999, whiteSpace: 'nowrap',
                      letterSpacing: '.03em',
                    }}>
                      MOST POPULAR
                    </div>
                  )}

                  <div style={{ marginBottom: 20 }}>
                    <div style={{
                      fontSize: 13, fontWeight: 600, marginBottom: 8,
                      color: plan.popular ? 'rgba(255,255,255,.7)' : t.textMuted,
                    }}>
                      {plan.name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 2, marginBottom: 6 }}>
                      <span style={{
                        fontFamily: "'Hanken Grotesk',sans-serif",
                        fontSize: 36, fontWeight: 700, letterSpacing: '-.03em',
                        color: plan.popular ? '#fff' : t.text,
                      }}>{plan.price}</span>
                      <span style={{ fontSize: 14, color: plan.popular ? 'rgba(255,255,255,.6)' : t.textMuted }}>{plan.period}</span>
                    </div>
                    <p style={{ fontSize: 13, color: plan.popular ? 'rgba(255,255,255,.65)' : t.textMuted, lineHeight: 1.5 }}>
                      {plan.desc}
                    </p>
                  </div>

                  <div style={{ borderTop: `1px solid ${plan.popular ? 'rgba(255,255,255,.15)' : t.border}`, paddingTop: 18, marginBottom: 20 }}>
                    {plan.features.map(f => (
                      <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={plan.popular ? 'rgba(255,255,255,.8)' : '#10B981'} strokeWidth="2.5" strokeLinecap="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span style={{ fontSize: 13, color: plan.popular ? 'rgba(255,255,255,.85)' : t.textMuted }}>
                          {f}
                        </span>
                      </div>
                    ))}
                  </div>

                  <Link href="/signup" style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    width: '100%', padding: '11px 0', borderRadius: 8,
                    fontSize: 14, fontWeight: 600,
                    background: plan.popular ? '#fff' : 'linear-gradient(135deg,#6366F1,#8B5CF6)',
                    color: plan.popular ? '#4F46E5' : '#fff',
                    transition: 'all .15s',
                    boxShadow: plan.popular ? '0 4px 12px rgba(0,0,0,.15)' : '0 0 20px rgba(99,102,241,.3)',
                  }}>
                    {plan.cta}
                  </Link>
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', fontSize: 13, color: t.textMuted, marginTop: 24 }}>
              All plans include a 14-day free trial. No credit card required to start.
            </p>
          </div>
        </section>

        {/* TESTIMONIAL */}
        <section style={{ padding: '80px max(24px, calc(50vw - 640px))', borderTop: `1px solid ${t.border}` }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <div style={{
              maxWidth: 700, margin: '0 auto', textAlign: 'center',
              padding: '48px 32px', borderRadius: 20,
              background: dark
                ? 'linear-gradient(145deg,rgba(99,102,241,.1),rgba(139,92,246,.08))'
                : 'linear-gradient(145deg,rgba(99,102,241,.05),rgba(139,92,246,.04))',
              border: `1px solid ${dark ? 'rgba(99,102,241,.2)' : 'rgba(99,102,241,.12)'}`,
              boxShadow: dark ? '0 0 60px rgba(99,102,241,.08)' : 'none',
            }}>
              <div style={{ fontSize: 32, marginBottom: 20, opacity: .6 }}>"</div>
              <p style={{
                fontFamily: "'Hanken Grotesk',sans-serif",
                fontSize: 20, fontWeight: 500, lineHeight: 1.6,
                color: t.text, marginBottom: 28, letterSpacing: '-.01em',
              }}>
                ColdE helped me land my first international client within a week. I was sleeping while it was sending personalized emails for me. The AI writes better cold emails than I ever could.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: 'linear-gradient(135deg,#6366F1,#8B5CF6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 700, fontSize: 16,
                }}>S</div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: t.text }}>Sarif</div>
                  <div style={{ fontSize: 13, color: t.textMuted }}>Freelance web developer, India</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section style={{ padding: '80px max(24px, calc(50vw - 640px)) 100px', borderTop: `1px solid ${t.border}`, position: 'relative', overflow: 'hidden' }}>
          <div style={{
            position: 'absolute', top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
            width: 600, height: 400,
            background: dark ? 'rgba(99,102,241,.08)' : 'rgba(99,102,241,.05)',
            filter: 'blur(80px)', borderRadius: '50%',
            pointerEvents: 'none',
          }} />
          <div style={{ maxWidth: 1280, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
            <h2 style={{
              fontFamily: "'Hanken Grotesk',sans-serif",
              fontSize: 42, fontWeight: 700, letterSpacing: '-.03em',
              color: t.text, marginBottom: 16, lineHeight: 1.2,
            }}>
              Ready to get your first<br />
              <span className="gradient-text">international client?</span>
            </h2>
            <p style={{ fontSize: 16, color: t.textMuted, marginBottom: 36, maxWidth: 420, margin: '0 auto 36px' }}>
              Set up in 5 minutes. No credit card required. ColdE starts finding and emailing businesses tonight.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/signup" className="btn-primary" style={{ padding: '13px 28px', fontSize: 15 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                Get started free
              </Link>
              <Link href="/login" className="btn-secondary" style={{
                border: `1px solid ${t.border}`, color: t.text, background: t.cardBg,
                padding: '13px 28px', fontSize: 15,
              }}>
                Sign in to dashboard
              </Link>
            </div>
            <p style={{ fontSize: 13, color: t.textMuted, marginTop: 20 }}>
              14-day free trial · Cancel anytime · No setup fees
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <footer style={{ borderTop: `1px solid ${t.border}`, padding: '48px max(24px, calc(50vw - 640px)) 32px' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40, marginBottom: 48 }} className="grid-mobile">
              {/* Brand */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: 7,
                    background: 'linear-gradient(135deg,#6366F1,#06B6D4)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 0 12px rgba(99,102,241,.35)',
                  }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
                  </div>
                  <span style={{ fontFamily: "'Hanken Grotesk',sans-serif", fontSize: 16, fontWeight: 700, color: t.text }}>ColdE</span>
                </div>
                <p style={{ fontSize: 14, color: t.textMuted, lineHeight: 1.7, maxWidth: 260 }}>
                  AI-powered cold email outreach that finds international clients for freelancers and agencies automatically.
                </p>
                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  {[
                    { icon: 'ti-brand-github', href: '#' },
                    { icon: 'ti-brand-twitter', href: '#' },
                    { icon: 'ti-brand-linkedin', href: '#' },
                  ].map((s) => (
                    <a key={s.icon} href={s.href} style={{
                      width: 32, height: 32, borderRadius: 8,
                      border: `1px solid ${t.border}`, background: t.cardBg,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: t.textMuted, fontSize: 14, transition: 'all .15s',
                    }}>
                      <i className={`ti ${s.icon}`} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>

              {/* Links */}
              {[
                {
                  label: 'Platform',
                  links: ['Dashboard', 'Campaigns', 'Email Log', 'Settings', 'Admin Panel'],
                },
                {
                  label: 'Solutions',
                  links: ['For Freelancers', 'For Agencies', 'Web Designers', 'International Outreach'],
                },
                {
                  label: 'Resources',
                  links: ['Documentation', 'Pricing', 'Privacy Policy', 'Terms of Service'],
                },
              ].map((col) => (
                <div key={col.label}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: t.text, textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: 14 }}>
                    {col.label}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {col.links.map(l => (
                      <a key={l} href="#" style={{ fontSize: 14, color: t.textMuted, transition: 'color .15s' }}
                        onMouseEnter={e => e.target.style.color = '#6366F1'}
                        onMouseLeave={e => e.target.style.color = t.textMuted}
                      >
                        {l}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ borderTop: `1px solid ${t.border}`, paddingTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <p style={{ fontSize: 13, color: t.textMuted }}>
                © 2026 ColdE Technologies. All rights reserved.
              </p>
              <div style={{ display: 'flex', gap: 20 }}>
                {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map(l => (
                  <a key={l} href="#" style={{ fontSize: 13, color: t.textMuted, transition: 'color .15s' }}
                    onMouseEnter={e => e.target.style.color = '#6366F1'}
                    onMouseLeave={e => e.target.style.color = t.textMuted}
                  >
                    {l}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}

const themes = {
  dark: {
    bg: '#090D16',
    navBg: 'rgba(9,13,22,.85)',
    text: '#E2E8FD',
    textMuted: '#64748B',
    border: 'rgba(148,163,184,.1)',
    cardBg: '#0F172A',
    previewBg: '#0F172A',
    previewHeader: '#131B2E',
    previewCard: '#131B2E',
  },
  light: {
    bg: '#F8FAFC',
    navBg: 'rgba(248,250,252,.9)',
    text: '#0F172A',
    textMuted: '#64748B',
    border: '#E2E8F0',
    cardBg: '#FFFFFF',
    previewBg: '#FFFFFF',
    previewHeader: '#F8FAFC',
    previewCard: '#F8FAFC',
  },
}










































// 'use client'
// import { useEffect } from 'react'
// import { useRouter } from 'next/navigation'

// export default function RootPage() {
//   const router = useRouter()

//   useEffect(() => {
//     router.push('/dashboard')
//   }, [])

//   return (
//     <div style={{
//       minHeight: '100vh',
//       display: 'flex',
//       alignItems: 'center',
//       justifyContent: 'center',
//       backgroundColor: '#09090b',
//     }}>
//       <div style={{ textAlign: 'center' }}>
//         <h1 style={{
//           fontSize: '32px',
//           fontWeight: '800',
//           background: 'linear-gradient(135deg, #6c47ff, #a78bfa)',
//           WebkitBackgroundClip: 'text',
//           WebkitTextFillColor: 'transparent',
//           backgroundClip: 'text',
//           marginBottom: '12px',
//         }}>
//           ColdE
//         </h1>
//         <div style={{
//           width: '24px',
//           height: '24px',
//           border: '2px solid #27272a',
//           borderTopColor: '#6c47ff',
//           borderRadius: '50%',
//           animation: 'spin 0.6s linear infinite',
//           margin: '0 auto',
//         }} />
//         <style>{`
//           @keyframes spin {
//             to { transform: rotate(360deg); }
//           }
//         `}</style>
//       </div>
//     </div>
//   )
// }
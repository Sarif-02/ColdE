'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const NICHES = [
  'Restaurant', 'Bakery', 'Cafe', 'Pizza Shop',
  'Dentist', 'Doctor', 'Physiotherapist', 'Optician',
  'Gym', 'Yoga Studio', 'Spa', 'Salon', 'Barber',
  'Lawyer', 'Accountant', 'Real Estate Agent',
  'Plumber', 'Electrician', 'Carpenter', 'Painter',
  'Florist', 'Boutique', 'Jewelry Store', 'Shoe Store',
  'Hotel', 'Guest House', 'Travel Agency',
  'Photographer', 'Videographer', 'Caterer',
  'Tailor', 'Mechanic', 'Car Wash', 'Pet Shop',
  'Furniture Store', 'Interior Designer', 'Architect',
]

const COUNTRIES = [
  { label: '🇺🇸 United States', value: 'United States' },
  { label: '🇬🇧 United Kingdom', value: 'United Kingdom' },
  { label: '🇨🇦 Canada', value: 'Canada' },
  { label: '🇦🇺 Australia', value: 'Australia' },
  { label: '🇳🇿 New Zealand', value: 'New Zealand' },
  { label: '🇩🇪 Germany', value: 'Germany' },
  { label: '🇫🇷 France', value: 'France' },
  { label: '🇦🇪 UAE', value: 'UAE' },
  { label: '🇸🇬 Singapore', value: 'Singapore' },
  { label: '🇿🇦 South Africa', value: 'South Africa' },
]

const TIMEZONES = [
  'America/New_York', 'America/Los_Angeles',
  'America/Chicago', 'Europe/London',
  'Europe/Paris', 'Europe/Berlin',
  'Asia/Dubai', 'Asia/Singapore',
  'Australia/Sydney', 'Asia/Kolkata',
]

const LIMIT_OPTIONS = [1, 10, 20, 30, 50, 60, 70, 100]

const DURATION_OPTIONS = [
  { label: '1 Day', days: 1 },
  { label: '3 Days', days: 3 },
  { label: '1 Week', days: 7 },
  { label: '2 Weeks', days: 14 },
  { label: '1 Month', days: 30 },
  { label: '3 Months', days: 90 },
  { label: 'Ongoing', days: null },
]

const Icons = {
  ArrowLeft: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Rocket: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  ),
  Refresh: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  ),
  Bot: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v4" />
      <line x1="8" y1="16" x2="8" y2="16" />
      <line x1="16" y1="16" x2="16" y2="16" />
    </svg>
  ),
  Edit: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Warning: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
}

const STEP_LABELS = [
  'Target',
  'Briefing',
  'Email Type',
  'Portfolio',
  'Schedule',
  'Preview',
]

export default function NewCampaignPage() {
  const { user, profile } = useAuth()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const totalSteps = 6

  // Step 1
  const [campaignName, setCampaignName] = useState('')
  const [niche, setNiche] = useState('')
  const [customNiche, setCustomNiche] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')

  // Step 2
  const [briefingWhy, setBriefingWhy] = useState('')
  const [briefingOffer, setBriefingOffer] = useState('')
  const [briefingInstructions, setBriefingInstructions] = useState('')
  const [mustInclude, setMustInclude] = useState('')
  const [mustNotInclude, setMustNotInclude] = useState('')

  // Step 3
  const [emailType, setEmailType] = useState('ai')
  const [manualTemplate, setManualTemplate] = useState('')
  const [manualSubject, setManualSubject] = useState('')

  // Step 4
  const [portfolioLinks, setPortfolioLinks] = useState([])
  const [selectedLinks, setSelectedLinks] = useState([])

  // Step 5
  const [dailyLimit, setDailyLimit] = useState(10)
  const [customLimit, setCustomLimit] = useState('')
  const [selectedDuration, setSelectedDuration] = useState('1 Week')
  const [durationStart, setDurationStart] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [durationEnd, setDurationEnd] = useState('')
  const [sendTimeStart, setSendTimeStart] = useState('09:00')
  const [sendTimeEnd, setSendTimeEnd] = useState('18:00')
  const [timezone, setTimezone] = useState('Europe/London')
  const [sendDays, setSendDays] = useState({
    monday: true, tuesday: true, wednesday: true,
    thursday: true, friday: true,
    saturday: false, sunday: false,
  })

  const [sendFollowUp, setSendFollowUp] = useState(true)

  // Step 6
  const [previewEmail, setPreviewEmail] = useState('')
  const [previewSubject, setPreviewSubject] = useState('')
  const [generating, setGenerating] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) loadPortfolioLinks()
  }, [user])

  async function loadPortfolioLinks() {
    const supabase = createClient()
    const { data } = await supabase
      .from('portfolio_links')
      .select('*')
      .eq('user_id', user.id)
    setPortfolioLinks(data || [])
    setSelectedLinks((data || []).map((l) => l.id))
  }

  function toggleLink(id) {
    setSelectedLinks((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    )
  }

  function toggleDay(day) {
    setSendDays((prev) => ({ ...prev, [day]: !prev[day] }))
  }

  function selectDuration(opt) {
    setSelectedDuration(opt.label)
    if (opt.days) {
      const end = new Date()
      end.setDate(end.getDate() + opt.days)
      setDurationEnd(end.toISOString().split('T')[0])
    } else {
      setDurationEnd('')
    }
  }

  function getFinalLimit() {
    if (customLimit && parseInt(customLimit) > 0) {
      return Math.min(parseInt(customLimit), 150)
    }
    return dailyLimit
  }

  function getPortfolioSummary() {
    return portfolioLinks
      .filter((l) => selectedLinks.includes(l.id))
      .map((l) => l.ai_summary)
      .filter(Boolean)
      .join('\n')
  }

  async function generatePreview() {
    setGenerating(true)
    setError('')
    try {
      const res = await fetch('/api/writer/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: niche || customNiche,
          country, city,
          briefingWhy, briefingOffer, briefingInstructions,
          mustInclude, mustNotInclude,
          portfolioSummary: getPortfolioSummary(),
          senderName: profile?.full_name || 'Sarif',
          agencyName: profile?.agency_name || 'ColdE',
          emailType, manualTemplate, manualSubject,
          isPreview: true,
        }),
      })
      const data = await res.json()
      setPreviewSubject(data.subject || '')
      setPreviewEmail(data.body || '')
    } catch {
      setError('Failed to generate preview.')
    }
    setGenerating(false)
  }

  async function launchCampaign() {
    setLaunching(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase
      .from('campaigns')
      .insert({
        user_id: user.id,
        name: campaignName ||
          `${niche || customNiche} — ${country}`,
        niche: niche || customNiche,
        country, city,
        email_type: emailType,
        manual_template: emailType === 'manual'
          ? manualTemplate : null,
        briefing_why: briefingWhy,
        briefing_offer: briefingOffer,
        briefing_instructions: briefingInstructions,
        must_include: mustInclude,
        must_not_include: mustNotInclude,
        daily_limit: getFinalLimit(),
        duration_start: durationStart,
        duration_end: durationEnd || null,
        send_time_start: sendTimeStart,
        send_time_end: sendTimeEnd,
        timezone,
        send_monday: sendDays.monday,
        send_tuesday: sendDays.tuesday,
        send_wednesday: sendDays.wednesday,
        send_thursday: sendDays.thursday,
        send_friday: sendDays.friday,
        send_saturday: sendDays.saturday,
        send_sunday: sendDays.sunday,
        status: 'active',
        emails_sent_today: 0,
        send_follow_up: sendFollowUp,
        follow_up_days: 3,
      })
    if (error) {
      setError('Failed to create campaign.')
      setLaunching(false)
      return
    }
    router.push('/dashboard/campaigns')
  }

  function validateStep() {
    if (step === 1) {
      if (!niche && !customNiche) {
        setError('Please select or enter a niche')
        return false
      }
      if (!country) {
        setError('Please select a target country')
        return false
      }
    }
    if (step === 2) {
      if (!briefingWhy) {
        setError('Please explain why you are contacting them')
        return false
      }
      if (!briefingOffer) {
        setError('Please explain what you are offering')
        return false
      }
    }
    if (step === 3 && emailType === 'manual') {
      if (!manualTemplate) {
        setError('Please write your email template')
        return false
      }
      if (!manualSubject) {
        setError('Please write a subject line')
        return false
      }
    }
    setError('')
    return true
  }

  function nextStep() {
    if (!validateStep()) return
    if (step === 5) generatePreview()
    setStep((s) => Math.min(s + 1, totalSteps))
    window.scrollTo(0, 0)
  }

  function prevStep() {
    setError('')
    setStep((s) => Math.max(s - 1, 1))
    window.scrollTo(0, 0)
  }

  return (
    <div className="animate-fade-in">

      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '24px',
      }}>
        <Link
          href="/dashboard/campaigns"
          className="btn-icon"
        >
          <Icons.ArrowLeft />
        </Link>
        <div>
          <h1 className="page-title">New campaign</h1>
          <p className="page-subtitle">
            Step {step} of {totalSteps} — {STEP_LABELS[step - 1]}
          </p>
        </div>
      </div>

      {/* Step Progress */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '28px',
        overflowX: 'auto',
        paddingBottom: '4px',
        gap: '0',
      }}>
        {STEP_LABELS.map((label, index) => {
          const stepNum = index + 1
          const isActive = stepNum === step
          const isDone = stepNum < step
          return (
            <div key={label} style={{
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
            }}>
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '5px',
              }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: isDone
                    ? 'var(--success)'
                    : isActive
                      ? 'var(--primary)'
                      : 'var(--muted)',
                  color: isDone || isActive
                    ? 'white'
                    : 'var(--muted-foreground)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: '700',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                  boxShadow: isActive
                    ? '0 0 0 4px rgba(99,102,241,0.15)'
                    : 'none',
                }}>
                  {isDone ? <Icons.Check /> : stepNum}
                </div>
                <span style={{
                  fontSize: '10px',
                  color: isActive
                    ? 'var(--primary)'
                    : 'var(--muted-foreground)',
                  fontWeight: isActive ? '600' : '400',
                  whiteSpace: 'nowrap',
                }}>
                  {label}
                </span>
              </div>

              {index < STEP_LABELS.length - 1 && (
                <div style={{
                  height: '2px',
                  width: '40px',
                  background: isDone
                    ? 'var(--success)'
                    : 'var(--muted)',
                  margin: '0 4px',
                  marginBottom: '18px',
                  flexShrink: 0,
                  transition: 'background 0.2s ease',
                }} />
              )}
            </div>
          )
        })}
      </div>

      {/* Step Content */}
      <div className="card" style={{ marginBottom: '16px' }}>

        {/* Error */}
        {error && (
          <div className="alert alert-danger"
            style={{ marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {/* STEP 1 — Target */}
        {step === 1 && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 className="section-title"
                style={{ fontSize: '17px', marginBottom: '4px' }}>
                🎯 Who are you targeting?
              </h2>
              <p style={{
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                Choose the type of business and location
              </p>
            </div>

            <div className="form-group">
              <label className="label">
                Campaign name
                <span className="label-optional">optional</span>
              </label>
              <input
                className="input"
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. UK Restaurants March 2026"
              />
            </div>

            <div className="form-group">
              <label className="label">Business niche</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginBottom: '10px',
              }}>
                {NICHES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setNiche(n)
                      setCustomNiche('')
                    }}
                    className={`pill ${niche === n ? 'active' : ''}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                className="input"
                type="text"
                value={customNiche}
                onChange={(e) => {
                  setCustomNiche(e.target.value)
                  setNiche('')
                }}
                placeholder="Or type a custom niche..."
              />
            </div>

            <div className="form-group">
              <label className="label">Target country</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
              }}>
                {COUNTRIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCountry(c.value)}
                    className={`pill ${country === c.value
                      ? 'active'
                      : ''
                      }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="label">
                City
                <span className="label-optional">
                  optional — leave blank for whole country
                </span>
              </label>
              <input
                className="input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. London, Manchester, New York..."
              />
            </div>
          </div>
        )}

        {/* STEP 2 — Briefing */}
        {step === 2 && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 className="section-title"
                style={{ fontSize: '17px', marginBottom: '4px' }}>
                📋 Brief the AI
              </h2>
              <p style={{
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                More detail = better emails. Be specific.
              </p>
            </div>

            <div className="form-group">
              <label className="label">
                Why are you contacting them?
              </label>
              <textarea
                className="textarea"
                value={briefingWhy}
                onChange={(e) => setBriefingWhy(e.target.value)}
                placeholder="e.g. They have no website and are losing customers to competitors who have an online presence..."
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="label">
                What are you offering?
              </label>
              <textarea
                className="textarea"
                value={briefingOffer}
                onChange={(e) => setBriefingOffer(e.target.value)}
                placeholder="e.g. Professional website starting from $299. Includes mobile design, contact form, Google Maps. Delivered in 5 days."
                rows={3}
              />
            </div>

            <div className="form-group">
              <label className="label">
                Special instructions for AI
                <span className="label-optional">optional</span>
              </label>
              <textarea
                className="textarea"
                value={briefingInstructions}
                onChange={(e) => setBriefingInstructions(e.target.value)}
                placeholder="e.g. Keep it short — max 5 lines. Be casual and friendly. End with a question."
                rows={2}
              />
            </div>

            <div style={{ borderTop: '1px solid var(--card-border)', paddingTop: '16px', marginTop: '4px' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '14px',
              }}
                className="must-grid"
              >
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="label" style={{
                    color: 'var(--success)',
                  }}>
                    ✅ Must include
                    <span className="label-optional">optional</span>
                  </label>
                  <p style={{
                    fontSize: '11px',
                    color: 'var(--muted-foreground)',
                    marginBottom: '6px',
                  }}>
                    AI must always mention these
                  </p>
                  <textarea
                    className="textarea"
                    value={mustInclude}
                    onChange={(e) => setMustInclude(e.target.value)}
                    placeholder="e.g. Always mention free mockup offer. Always include portfolio link."
                    rows={3}
                    style={{ borderColor: 'rgba(16,185,129,0.25)' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="label" style={{
                    color: 'var(--destructive)',
                  }}>
                    ❌ Must not include
                    <span className="label-optional">optional</span>
                  </label>
                  <p style={{
                    fontSize: '11px',
                    color: 'var(--muted-foreground)',
                    marginBottom: '6px',
                  }}>
                    AI must never say these
                  </p>
                  <textarea
                    className="textarea"
                    value={mustNotInclude}
                    onChange={(e) => setMustNotInclude(e.target.value)}
                    placeholder="e.g. Don't mention pricing. Don't use the word cheap."
                    rows={3}
                    style={{ borderColor: 'rgba(239,68,68,0.25)' }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — Email Type */}
        {step === 3 && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 className="section-title"
                style={{ fontSize: '17px', marginBottom: '4px' }}>
                ✉️ Choose email type
              </h2>
              <p style={{
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                AI custom writes unique emails per business.
                Manual sends the same to everyone.
              </p>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginBottom: '24px',
            }}
              className="type-grid"
            >
              {[
                {
                  id: 'ai',
                  icon: Icons.Bot,
                  title: 'AI custom email',
                  desc: 'Unique personalized email for every business. Higher reply rate.',
                  color: 'var(--secondary)',
                  bg: 'var(--icon-bg-cyan)',
                },
                {
                  id: 'manual',
                  icon: Icons.Edit,
                  title: 'Manual template',
                  desc: 'Same email sent to everyone. You write it exactly as you want.',
                  color: 'var(--primary)',
                  bg: 'var(--icon-bg-primary)',
                },
              ].map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setEmailType(type.id)}
                  style={{
                    padding: '18px',
                    borderRadius: '12px',
                    border: emailType === type.id
                      ? '2px solid var(--primary)'
                      : '1px solid var(--card-border)',
                    background: emailType === type.id
                      ? 'rgba(99,102,241,0.04)'
                      : 'var(--background)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    background: type.bg,
                    color: type.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px',
                  }}>
                    <type.icon />
                  </div>
                  <p style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    margin: '0 0 4px',
                  }}>
                    {type.title}
                  </p>
                  <p style={{
                    fontSize: '12px',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                    lineHeight: '1.5',
                  }}>
                    {type.desc}
                  </p>
                </button>
              ))}
            </div>

            {emailType === 'manual' && (
              <div>
                <div className="alert alert-info"
                  style={{ marginBottom: '16px', fontSize: '12px' }}>
                  Variables:{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{business_name}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{city}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{niche}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{owner_name}}'}
                  </code>
                </div>

                <div className="form-group">
                  <label className="label">Subject line</label>
                  <input
                    className="input"
                    type="text"
                    value={manualSubject}
                    onChange={(e) => setManualSubject(e.target.value)}
                    placeholder="e.g. Quick question about {{business_name}}"
                  />
                </div>

                <div className="form-group">
                  <label className="label">Email body</label>
                  <textarea
                    className="textarea"
                    value={manualTemplate}
                    onChange={(e) => setManualTemplate(e.target.value)}
                    placeholder={`Hi {{owner_name}},\n\nI came across {{business_name}} in {{city}}...`}
                    rows={8}
                  />
                </div>
              </div>
            )}

            {emailType === 'ai' && (
              <div className="alert alert-success">
                <Icons.Check />
                AI will read your briefing and write a unique
                personalized email for each business found.
                You'll see a preview in Step 6.
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — Portfolio */}
        {step === 4 && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 className="section-title"
                style={{ fontSize: '17px', marginBottom: '4px' }}>
                🔗 Portfolio links
              </h2>
              <p style={{
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                AI will reference these when writing emails.
                Select the most relevant ones.
              </p>
            </div>

            {portfolioLinks.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '32px',
                background: 'var(--background)',
                borderRadius: '12px',
                border: '1px solid var(--card-border)',
              }}>
                <p style={{
                  fontSize: '14px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '12px',
                }}>
                  No portfolio links added yet.
                </p>
                <p style={{
                  fontSize: '13px',
                  color: 'var(--muted-foreground)',
                }}>
                  You can continue — AI will use your briefing only.
                </p>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}>
                {portfolioLinks.map((link) => (
                  <div
                    key={link.id}
                    onClick={() => toggleLink(link.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '10px',
                      border: selectedLinks.includes(link.id)
                        ? '2px solid var(--primary)'
                        : '1px solid var(--card-border)',
                      background: selectedLinks.includes(link.id)
                        ? 'rgba(99,102,241,0.04)'
                        : 'var(--background)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '5px',
                      border: selectedLinks.includes(link.id)
                        ? '2px solid var(--primary)'
                        : '2px solid var(--card-border)',
                      background: selectedLinks.includes(link.id)
                        ? 'var(--primary)'
                        : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      color: 'white',
                      marginTop: '1px',
                    }}>
                      {selectedLinks.includes(link.id) && (
                        <Icons.Check />
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '4px',
                      }}>
                        <span className="badge badge-purple">
                          {link.label}
                        </span>
                        <span style={{
                          fontSize: '12px',
                          color: 'var(--primary)',
                        }}>
                          {link.url}
                        </span>
                      </div>
                      {link.ai_summary && (
                        <p style={{
                          fontSize: '12px',
                          color: 'var(--muted-foreground)',
                          margin: 0,
                          lineHeight: '1.5',
                        }}>
                          {link.ai_summary}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 5 — Schedule */}
        {step === 5 && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 className="section-title"
                style={{ fontSize: '17px', marginBottom: '4px' }}>
                ⏰ Set your schedule
              </h2>
              <p style={{
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                Control when and how many emails are sent
              </p>
            </div>

            {/* Daily Limit */}
            <div className="form-group">
              <label className="label">Daily email limit</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginBottom: '10px',
              }}>
                {LIMIT_OPTIONS.map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => {
                      setDailyLimit(limit)
                      setCustomLimit('')
                    }}
                    className={`pill ${dailyLimit === limit && !customLimit
                      ? 'active'
                      : ''
                      }`}
                  >
                    {limit}
                  </button>
                ))}
              </div>
              <input
                className="input"
                type="number"
                value={customLimit}
                onChange={(e) => {
                  setCustomLimit(e.target.value)
                  setDailyLimit(0)
                }}
                placeholder="Custom limit (max 150)"
                min="1"
                max="150"
              />
              {getFinalLimit() > 50 && (
                <div className="alert alert-warning"
                  style={{ marginTop: '10px', fontSize: '12px' }}>
                  <Icons.Warning />
                  High limit may trigger spam filters on new accounts.
                  Start with 10-20/day.
                </div>
              )}
            </div>

            {/* Duration */}
            <div className="form-group">
              <label className="label">Campaign duration</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginBottom: '12px',
              }}>
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => selectDuration(opt)}
                    className={`pill ${selectedDuration === opt.label
                      ? 'active'
                      : ''
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
              }}>
                <div>
                  <label className="label"
                    style={{ fontSize: '11px' }}>
                    Start date
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={durationStart}
                    onChange={(e) => setDurationStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label"
                    style={{ fontSize: '11px' }}>
                    End date
                    <span className="label-optional">
                      empty = ongoing
                    </span>
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={durationEnd}
                    onChange={(e) => setDurationEnd(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Time Window */}
            <div className="form-group">
              <label className="label">Send time window</label>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '12px',
              }}
                className="time-grid"
              >
                <div>
                  <label className="label"
                    style={{ fontSize: '11px' }}>From</label>
                  <input
                    className="input"
                    type="time"
                    value={sendTimeStart}
                    onChange={(e) => setSendTimeStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label"
                    style={{ fontSize: '11px' }}>To</label>
                  <input
                    className="input"
                    type="time"
                    value={sendTimeEnd}
                    onChange={(e) => setSendTimeEnd(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label"
                    style={{ fontSize: '11px' }}>Timezone</label>
                  <select
                    className="input"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Days */}
            <div className="form-group">
              <label className="label">Send on these days</label>
              <div style={{
                display: 'flex',
                gap: '6px',
                flexWrap: 'wrap',
              }}>
                {Object.entries(sendDays).map(([day, active]) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`pill ${active ? 'active' : ''}`}
                    style={{ textTransform: 'capitalize' }}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            {/* Follow-up Settings */}
            <div className="form-group">
              <label className="label">Follow-up emails</label>
              <div style={{
                padding: '14px 16px',
                borderRadius: '10px',
                background: 'var(--background)',
                border: '1px solid var(--card-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div>
                  <p style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: 'var(--foreground)',
                    margin: 0,
                  }}>
                    Send follow-up if no reply
                  </p>
                  <p style={{
                    fontSize: '12px',
                    color: 'var(--muted-foreground)',
                    margin: '3px 0 0',
                  }}>
                    Automatically follow up after 3 days
                  </p>
                </div>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={sendFollowUp}
                    onChange={(e) => setSendFollowUp(e.target.checked)}
                  />
                  <span className="toggle-slider" />
                </label>
              </div>
            </div>

            {/* Summary Box */}
            <div style={{
              padding: '14px 16px',
              borderRadius: '10px',
              background: 'var(--background)',
              border: '1px solid var(--card-border)',
            }}>
              <p style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--foreground)',
                marginBottom: '8px',
              }}>
                Campaign summary
              </p>
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                fontSize: '12px',
                color: 'var(--muted-foreground)',
              }}>
                <span>📧 {getFinalLimit()} emails/day</span>
                <span>
                  ⏰ {sendTimeStart} — {sendTimeEnd} ({timezone})
                </span>
                <span>
                  📅 {selectedDuration}
                  {durationEnd
                    ? ` (until ${new Date(durationEnd)
                      .toLocaleDateString()})`
                    : ' (ongoing)'}
                </span>
                <span>
                  📆 {Object.entries(sendDays)
                    .filter(([, v]) => v)
                    .map(([d]) => d.slice(0, 3))
                    .join(', ')}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 6 — Preview */}
        {step === 6 && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h2 className="section-title"
                style={{ fontSize: '17px', marginBottom: '4px' }}>
                👁️ Preview and launch
              </h2>
              <p style={{
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                Review a sample email before launching
              </p>
            </div>

            {/* Email Preview */}
            <div style={{
              border: '1px solid var(--card-border)',
              borderRadius: '12px',
              overflow: 'hidden',
              marginBottom: '20px',
            }}>
              <div style={{
                padding: '14px 16px',
                background: 'var(--background)',
                borderBottom: '1px solid var(--card-border)',
              }}>
                <p style={{
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  margin: '0 0 3px',
                }}>
                  From: {profile?.sender_email || 'your@email.com'}
                </p>
                <p style={{
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  margin: '0 0 6px',
                }}>
                  To: sample@{(niche || 'business').toLowerCase()
                    .replace(/\s/g, '')}.com
                </p>
                <p style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--foreground)',
                  margin: 0,
                }}>
                  {previewSubject || 'Generating subject...'}
                </p>
              </div>

              <div style={{
                padding: '18px',
                minHeight: '120px',
              }}>
                {generating ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    color: 'var(--muted-foreground)',
                    fontSize: '13px',
                  }}>
                    <div className="spinner"
                      style={{ width: '18px', height: '18px' }} />
                    AI is writing your sample email...
                  </div>
                ) : previewEmail ? (
                  <pre style={{
                    fontFamily: 'inherit',
                    fontSize: '13px',
                    color: 'var(--foreground)',
                    lineHeight: '1.7',
                    whiteSpace: 'pre-wrap',
                    margin: 0,
                  }}>
                    {previewEmail}
                  </pre>
                ) : (
                  <p style={{
                    color: 'var(--muted-foreground)',
                    fontSize: '13px',
                    fontStyle: 'italic',
                  }}>
                    No preview yet
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={generatePreview}
              disabled={generating}
              className="btn-secondary"
              style={{ marginBottom: '16px' }}
            >
              <Icons.Refresh />
              Regenerate preview
            </button>

            {/* Campaign Summary */}
            <div style={{
              padding: '14px 16px',
              borderRadius: '10px',
              background: 'var(--background)',
              border: '1px solid var(--card-border)',
              marginBottom: '20px',
              fontSize: '13px',
              color: 'var(--muted-foreground)',
              lineHeight: '1.8',
            }}>
              <p style={{
                fontWeight: '600',
                color: 'var(--foreground)',
                marginBottom: '6px',
                fontSize: '13px',
              }}>
                Campaign settings
              </p>
              <div>🏪 {niche || customNiche}</div>
              <div>
                🌍 {country}{city ? `, ${city}` : ''}
              </div>
              <div>
                ✉️ {emailType === 'ai'
                  ? 'AI custom email'
                  : 'Manual template'}
              </div>
              <div>📧 {getFinalLimit()} emails/day</div>
              <div>📅 {selectedDuration}</div>
            </div>

            {error && (
              <div className="alert alert-danger"
                style={{ marginBottom: '16px' }}>
                {error}
              </div>
            )}

            {/* Launch Button */}
            <button
              onClick={launchCampaign}
              disabled={launching || generating}
              className="btn-primary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '13px',
                fontSize: '15px',
              }}
            >
              {launching ? (
                <>
                  <div className="spinner"
                    style={{ width: '18px', height: '18px' }} />
                  Launching...
                </>
              ) : (
                <>
                  <Icons.Rocket />
                  Launch campaign
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <button
          onClick={prevStep}
          disabled={step === 1}
          className="btn-secondary"
          style={{ opacity: step === 1 ? 0.4 : 1 }}
        >
          <Icons.ArrowLeft />
          Previous
        </button>

        <span style={{
          fontSize: '12px',
          color: 'var(--muted-foreground)',
        }}>
          {step} / {totalSteps}
        </span>

        {step < totalSteps && (
          <button
            onClick={nextStep}
            className="btn-primary"
          >
            Next
            <Icons.ArrowRight />
          </button>
        )}

        {step === totalSteps && (
          <div style={{ width: '90px' }} />
        )}
      </div>

      <style jsx global>{`
        @media (max-width: 640px) {
          .must-grid { grid-template-columns: 1fr !important; }
          .type-grid { grid-template-columns: 1fr !important; }
          .time-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}
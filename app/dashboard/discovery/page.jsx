'use client'
import { googleMapsSearch } from '@/lib/recovery/policy.mjs'
import { websiteFilters } from '@/lib/recovery/website.mjs'
import Link from 'next/link'
import { useEffect, useState } from 'react'
const places = '/api/finder/businesses',
  contacts = '/api/contacts'
import { countries, categories } from '@/lib/recovery/markets.mjs'
import DiscoveryOptions, {manualDiscovery} from '../DiscoveryOptions'
const plans = '/api/campaigns/discovery'
const shortFilterLabels = {
  opportunity: 'Potentially no website',
  no_website_found: 'No site found after review',
  third_party_listing_only: 'Third-party listing only',
  independent_website: 'Independent website',
  unconfirmed: 'Unconfirmed',
}
const fields = ['email', 'business', 'country', 'source', 'kind']
async function api(url, method = 'GET', body) {
  const r = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Request failed.')
  return data
}
function Field({ name, label, required = true, ...props }) {
  return (
    <label>
      {label || name}
      <input className="input" name={name} required={required} {...props} />
    </label>
  )
}
export default function Discovery() {
  const [records, setRecords] = useState([]),
    [saved, setSaved] = useState([]),
    [people, setPeople] = useState([]),
    [msg, setMsg] = useState('Loading records…'),
    [busy, setBusy] = useState(false),
    [selected, setSelected] = useState(null)
  const [csv, setCsv] = useState(''),
    [businessCsv, setBusinessCsv] = useState(''),
    [search, setSearch] = useState('')
  const [morePeople, setMorePeople] = useState(false),
    [moreSaved, setMoreSaved] = useState(false)
  const [readErrors, setReadErrors] = useState({})
  const [nextSearch, setNextSearch] = useState(null)
  const [regions, setRegions] = useState([])
  const [counts, setCounts] = useState(null)
  const [matchTotal, setMatchTotal] = useState(null)
  const [chosen, setChosen] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [campaignId, setCampaignId] = useState('')
  const [country, setCountry] = useState('US')
  const [city, setCity] = useState('')
  const [category, setCategory] = useState('Restaurant')
  const campaign = campaigns.find((c) => c.id === campaignId)
  const [retry,setRetry]=useState(false)
  const [coverage,setCoverage]=useState(null)
  const [provider,setProvider]=useState('overture')
  const [options,setOptions]=useState(manualDiscovery)
  const key=city.trim().replace(/\s+/g,' ').toLowerCase()
  const matchesRegion=r=>r.country===country && r.city_key===key
  const pending=coverage?.requests.some(matchesRegion)
  function chooseCampaign(id, options) {
    const c = options.find((c) => c.id === id)
    setCampaignId(c?.id || '')
    const d=c?.discovery
    setOptions(d ? {frequency:d.frequency,language:d.language,senderCountry:d.sender_country||'',websiteStatus:d.website_filter} : manualDiscovery)
    if (c) {
      setCountry(d?.country || c.country || 'US')
      setCity(d?.city || c.city || '')
      setCategory(d?.category || (categories.includes(c.niche) ? c.niche : ''))
    }
  }
  function resetSearch() {
    setChosen([])
    setRecords([])
    setCounts(null)
    setNextSearch(null)
    setMsg('')
  }
  async function saveSelection(rows) {
    const first = rows[0]
    const result = await api(places, 'POST', {
      action: 'save_opportunities',
      campaignId,
      release: first.release,
      city: first.city,
      country: first.country,
      category: first.category,
      ids: rows.map((r) => r.source_id),
    })
    setChosen([])
    await refresh()
    document.getElementById('saved-opportunities')?.scrollIntoView({ block: 'start' })
    return (
      result.saved +
      (result.saved === 1 ? ' business saved' : ' businesses saved') +
      (campaign ? ' to ' + campaign.name : '') +
      '.'
    )
  }
  const [contactBusiness, setContactBusiness] = useState(null)
  const [candidate, setCandidate] = useState(null)
  const [candidates, setCandidates] = useState([])
  async function refresh() {
    const [a, b] = await Promise.all([api(places), api(contacts)])
    setSaved(a.businesses)
    setMoreSaved(a.hasMore)
    setPeople(b.contacts)
    setMorePeople(b.hasMore)
    setReadErrors({})
  }
  useEffect(() => {
    let live = true
    api(places + '?campaigns=1')
      .then((d) => {
        if (!live) return
        setCampaigns(d.campaigns)
        const id = new URLSearchParams(window.location.search).get('campaign')
        if (id) chooseCampaign(id, d.campaigns)
        setRetry(new URLSearchParams(window.location.search).get('setup')==='retry')
      })
      .catch((e) => {
        if (live) setMsg(e.message)
      })
    api(places + '?regions=1')
      .then((d) => {
        if (live) { setRegions(d.regions); setCoverage(d) }
      })
      .catch(() => {
        if (live) setRegions(null)
      })
    Promise.allSettled([api(places), api(contacts)]).then(([a, b]) => {
      if (!live) return
      const errors = {}
      if (a.status === 'fulfilled') {
        setSaved(a.value.businesses)
        setMoreSaved(a.value.hasMore)
      } else errors.businesses = a.reason.message
      if (b.status === 'fulfilled') {
        setPeople(b.value.contacts)
        setMorePeople(b.value.hasMore)
      } else errors.contacts = b.reason.message
      setReadErrors(errors)
      setMsg('')
    })
    return () => {
      live = false
    }
  }, [])
  async function act(fn) {
    setBusy(true)
    try {
      setMsg((await fn()) || 'Saved.')
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy(false)
    }
  }
  const submit = (fn) => (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    act(() => fn(f))
  }
  const update = async (method, body) => {
    const r = await api(contacts, method, body)
    await refresh()
    return r
  }
  return (
    <div className="workspace-view recovery-workspace">
      <header className="page-header">
        <h1 className="page-title">Discovery &amp; contacts</h1>
      </header>
      {retry && <p role="alert">Campaign created. Check the discovery settings and save them again to confirm the plan.</p>}
      <p aria-live="polite"  className="page-subtitle">
        {busy ? 'Working…' : msg}
      </p>
      <section className="card">
        <h2 className="section-title">Find businesses</h2>
        <p>
          {regions === null
            ? 'Regional coverage could not be loaded.'
            : regions.length
              ? 'Installed regional extracts · ' +
                regions
                  .map(
                    (r) =>
                      r.city_key.replace(/\b\w/g, (c) => c.toUpperCase()) +
                      ' (' +
                      r.country +
                      ')',
                  )
                  .join(', ')
              : 'No installed city-center extracts.'}
        </p>
        <form
          className="recovery-form"
          onChange={resetSearch}
          onSubmit={submit(async (f) => {
            resetSearch()
            const d = await api(places, 'POST', f)
            setRecords(d.businesses)
            setCounts(d.counts)
            setMatchTotal(d.total)
            if (d.nextCursor)
              setNextSearch({ ...f, provider: 'overture', cursor: d.nextCursor })
            const result = d.total
              ? d.total + ' matching businesses. Save a business to review its contacts.'
              : 'No business matches in this search area.'
            return [result, d.notice].filter(Boolean).join(' ')
          })}
        >
          <label>
            Campaign
            <select
              disabled={busy}
              className="input"
              value={campaignId}
              onChange={(e) => chooseCampaign(e.target.value, campaigns)}
            >
              <option value="">Workspace only</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Website status
            <select className="input" name="websiteStatus" value={options.websiteStatus} onChange={e=>setOptions({...options,websiteStatus:e.target.value})}>
              {Object.entries(websiteFilters).map(([k, v]) => (
                <option key={k} value={k} title={v}>
                  {shortFilterLabels[k] || v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Source
            <select className="input" name="provider" value={provider} onChange={e=>setProvider(e.target.value)}>
              <option value="overture">Overture Maps</option>
              <option value="osm">OpenStreetMap</option>
            </select>
          </label>
          {provider==='osm' && <label>Search radius<select name="radius" className="input" defaultValue="2500">
            {[500,1000,2500,5000].map(m=><option key={m} value={m}>{m} metres</option>)}
          </select></label>}
          <label>
            Country
            <select
              className="input"
              name="country"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value)
                setCity('')
              }}
            >
              {Object.entries(countries).map(([k,name]) => (
                <option key={k} value={k}>{name} ({k})</option>
              ))}
            </select>
          </label>
          <Field
            name="city"
            label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            list="discovery-cities"
          />
          <datalist id="discovery-cities">
            {regions
              ?.filter((r) => r.country === country)
              .map((r) => (
                <option key={r.country + r.city_key} value={r.city_key} />
              ))}
          </datalist>
          <label>
            Category
            <select
              className="input"
              name="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="" disabled>Choose a supported category</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <button className="btn-primary" disabled={busy}>
            Search
          </button>
        </form>
        {coverage && <details>
          <summary>Coverage and providers · {regions.length} installed regions</summary>
          <p>{Object.values(countries).join(' · ')}. Only the listed boundaries have Overture data. OpenStreetMap live search {coverage.liveConfigured?'configured':'requires provider endpoints'}.</p>
          <p>Overture and authorized workspace contacts · no lookup fee. {coverage.verificationConfigured
            ? coverage.verificationProvider + ' checks use provider credits. Attempts in this workspace over 24 hours · ' + coverage.verificationAttempts
            : 'Optional mailbox validation is unavailable'}. Current provider-valid results · {coverage.validated}. Checks expire after 30 days and never grant permission to send.</p>
          {regions.map(r=><details key={r.country+r.city_key}>
            <summary>{r.city_key} ({r.country}) · {r.row_count} businesses · {r.mailboxes} published general mailboxes</summary>
            <p>Overture {r.release} · imported {new Date(r.imported_at).toLocaleDateString()} · bounds {JSON.stringify(r.bbox)}</p>
            <p>{Object.entries(r.classifications||{}).map(([k,v])=>k.replaceAll('_',' ')+' '+v).join(' · ')}</p>
            <p>Records with email data · {r.field_counts?.email_field ?? 'unmeasured'}</p>
          </details>)}
          {coverage.requests.filter(r=>!regions.some(a=>a.country===r.country&&a.city_key===r.city_key)).map(r=><p key={r.country+r.city_key}>Pending operator review · {r.city_key} ({r.country})</p>)}
        </details>}
        {coverage && !coverage.allowed.includes(country) && <p>Discovery available for {countries[country]}. Delivery requires country approval.</p>}
        {provider==='overture' && key && coverage && !regions.some(matchesRegion) && <p>
          {pending ? 'Regional preparation pending operator review.' : <>No installed extract for this region. <button type="button" className="btn-secondary" disabled={busy} onClick={()=>act(async()=>{
            const r=await api(plans,'POST',{action:'prepare',city,country})
            const d=await api(places+'?regions=1')
            setCoverage(d); setRegions(d.regions)
            return r.state==='pending'?'Region requested for operator review.':'Region installed.'
          })}>Request region</button></>}
        </p>}
        {campaign && provider==='overture' && <details>
          <summary>Campaign discovery settings · {campaign.discovery?.state?.replaceAll('_',' ') || 'manual'}</summary>
          {campaign.discovery?.task_id && <button className="btn-secondary" disabled={busy} onClick={()=>act(async()=>{
            await api(plans,'POST',{action:'continue',campaignId})
            const list=(await api(places+'?campaigns=1')).campaigns
            setCampaigns(list)
            await refresh()
            return 'Discovery · '+list.find(c=>c.id===campaignId)?.discovery?.state.replaceAll('_',' ')
          })}>Continue saved discovery</button>}
          <p>Use the country, city, category and website filter above for {campaign.name}. Existing saved businesses stay in the campaign.</p>
          <form className="recovery-form" onSubmit={submit(async()=>{
            const r=await api(plans,'POST',{campaignId,country,city,category,...options,portfolioIds:campaign.discovery?.portfolio_ids})
            setRetry(false)
            setCampaigns((await api(places+'?campaigns=1')).campaigns)
            await refresh()
            return 'Discovery · '+r.state.replaceAll('_',' ')+(r.last_error?' · '+r.last_error:'')
          })}>
            <DiscoveryOptions value={options} onChange={setOptions}/>
            <button className="btn-secondary" disabled={busy||!key||!category}>Save discovery settings</button>
          </form>
        </details>}
        {records.some((b) => b.provider === 'Overture Maps') && (
          <p>
            <a href="/data-licenses/Overture.txt" target="_blank" rel="noreferrer">
              Overture data sources and licenses
            </a>
          </p>
        )}
        {counts && (
          <p>
            Matching businesses · {matchTotal} ·{' '}
            {Object.entries(websiteFilters)
              .filter(([k]) => !['all', 'opportunity'].includes(k))
              .map(([k, label]) => label + ' ' + (counts[k] || 0))
              .join(' · ')}
          </p>
        )}
        {chosen.length > 0 && (
          <button
            className="btn-primary"
            disabled={busy}
            onClick={() =>
              act(() => saveSelection(records.filter((b) => chosen.includes(b.source_id))))
            }
          >
            Save {chosen.length} selected{campaign ? ' to ' + campaign.name : ''}
          </button>
        )}
        {records.map((b) => (
          <p key={b.source_id} style={{ overflowWrap: 'anywhere' }}>
            {b.release && (
              <input
                type="checkbox"
                aria-label={'Select ' + b.name}
                checked={chosen.includes(b.source_id)}
                disabled={busy || (!chosen.includes(b.source_id) && chosen.length >= 50)}
                onChange={(e) =>
                  setChosen(
                    e.target.checked
                      ? [...chosen, b.source_id]
                      : chosen.filter((id) => id !== b.source_id),
                  )
                }
              />
            )}
            <strong>{b.name}</strong> ·{' '}
            <a
              href={googleMapsSearch(b.name, b.city, b.country)}
              target="_blank"
              rel="noreferrer"
            >
              Check on Google Maps
            </a>{' '}
            · {(b.website_review?.status || b.classification.status).replaceAll('_', ' ')} ·{' '}
            {b.classification.confidence.replaceAll('_', ' ')} · {b.attribution} · Source date{' '}
            {b.observed_at || 'unknown'} ·{' '}
            {b.candidates == null
              ? 'Contact availability unassessed'
              : b.candidates === 1
                ? '1 published contact candidate'
                : b.candidates + ' published contact candidates'}
            {b.classification.evidence.map((item, i) => (
              <span key={i}>
                {' '}
                · {item.channel || item.type || 'Review'} {item.url || item.source}
              </span>
            ))}{' '}
            <button
              className="btn-secondary"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  if (b.release) return saveSelection([b])
                  await api(places, 'POST', { action: 'bookmark', record: b })
                  await refresh()
                })
              }
            >
              {campaign && b.release ? 'Save to ' + campaign.name : 'Bookmark'}
            </button>
          </p>
        ))}
        {nextSearch && (
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const page = await api(places, 'POST', nextSearch)
                setRecords((previous) => [...previous, ...page.businesses])
                setNextSearch(
                  page.nextCursor ? { ...nextSearch, cursor: page.nextCursor } : null,
                )
                return page.notice
              })
            }
          >
            Load more search results
          </button>
        )}
      </section>
      <section className="card">
        <h2 id="saved-opportunities" className="section-title">
          Saved businesses
        </h2>
        <label>
          Filter records
          <input
            className="input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {readErrors.businesses ? (
          <p role="alert">{readErrors.businesses}</p>
        ) : saved.length ? (
          saved
            .filter((b) =>
              (b.name + ' ' + b.city + ' ' + b.category)
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((b) => (
              <div key={b.id}>
                {b.name} · {b.city} · {b.provider} ·{' '}
                {(b.website_review?.status || b.classification.status).replaceAll('_', ' ')}{' '}
                · {b.colde_contacts?.[0]?.count ?? 'unknown'} linked contacts
                {campaign &&
                  (b.colde_campaign_businesses?.some(
                    (link) => link.campaign_id === campaignId,
                  ) ? (
                    <span> · In {campaign.name}</span>
                  ) : (
                    <button
                      className="btn-secondary"
                      disabled={busy}
                      onClick={() =>
                        act(async () => {
                          await api(places, 'POST', {
                            action: 'link_campaign',
                            id: b.id,
                            campaignId,
                          })
                          await refresh()
                          return 'Business added to ' + campaign.name + '.'
                        })
                      }
                    >
                      Add to {campaign.name}
                    </button>
                  ))}{' '}
                <button
                  className="btn-secondary"
                  disabled={busy}
                  onClick={() =>
                    act(async () => {
                      setSelected(null)
                      setCandidate(null)
                      setCandidates([])
                      setContactBusiness(b)
                      const d = await api('/api/finder/emails', 'POST', {
                        businessId: b.id,
                      })
                      setCandidates(d.results)
                      document
                        .getElementById('authorized-contacts')
                        ?.scrollIntoView({ block: 'start' })
                      return d.message
                    })
                  }
                >
                  Review contacts
                </button>
                <details>
                  <summary>Review website</summary>
                  <p>
                    Saved business ID · {b.id}<br/>
                    {[b.name, b.city, b.country].join(' · ')} ·{' '}
                    {b.website_review?.source || b.classification.attribution}
                    {b.website_review?.website && ' · '+b.website_review.website}
                    {b.website_review?.assessed_at &&
                      ' · Reviewed ' +
                        new Date(b.website_review.assessed_at).toLocaleDateString()}
                  </p>
                  <p>Check the name, location and linked pages. Keep temporary errors unconfirmed. Use unavailable only for a known site after repeated checks.</p>
                  {b.classification.evidence?.map((e, i) => (
                    <p key={i} style={{ overflowWrap: 'anywhere' }}>
                      {e.url || e.source}
                    </p>
                  ))}
                  <form
                    className="recovery-form"
                    onSubmit={submit(async (values) => {
                      await api(places, 'POST', {
                        action: 'review_website',
                        id: b.id,
                        ...values,
                      })
                      await refresh()
                      return 'Website assessment saved. Search again to update the counts.'
                    })}
                  >
                    <select
                      className="input"
                      aria-label="Assessment"
                      name="status"
                      defaultValue={b.website_review?.status || 'unconfirmed'}
                    >
                      {[
                        'unconfirmed',
                        'independent_website',
                        'no_website_found',
                        'website_unavailable',
                      ].map((k) => (
                        <option key={k} value={k}>
                          {websiteFilters[k]}
                        </option>
                      ))}
                    </select>
                    <Field
                      name="website"
                      label="Official URL if found"
                      required={false}
                      defaultValue={b.website_review?.website || ''}
                    />
                    <Field
                      name="evidence"
                      label="Evidence matching this business and location"
                      minLength={12}
                      maxLength={500}
                      defaultValue={b.website_review?.source || ''}
                    />
                    <button className="btn-secondary" disabled={busy}>
                      Save assessment
                    </button>
                  </form>
                </details>
              </div>
            ))
        ) : (
          <p>No saved businesses.</p>
        )}
        {moreSaved && (
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const d = await api(places + '?page=' + Math.floor(saved.length / 50))
                setSaved([...saved, ...d.businesses])
                setMoreSaved(d.hasMore)
                return 'Loaded another page.'
              })
            }
          >
            Load more businesses
          </button>
        )}
        <details>
          <summary>Add a business</summary>
          <form
            className="recovery-form"
            onSubmit={submit(async (f) => {
              await api(places, 'POST', { action: 'manual', record: f })
              await refresh()
            })}
          >
            {['name', 'country', 'city', 'category'].map((k) => (
              <Field key={k} name={k} />
            ))}
            <Field name="website" type="url" required={false} />
            <label>
              Website review
              <select className="input" name="reviewStatus">
                <option value="">Use listed URL evidence</option>
                <option value="website_unavailable">Website unavailable</option>
                <option value="no_website_found">No independent website found</option>
              </select>
            </label>
            <Field name="reviewEvidence" label="Review evidence" required={false} />
            <button className="btn-secondary" disabled={busy}>
              Save business
            </button>
          </form>
        </details>
        <details>
          <summary>Import businesses from CSV</summary>
          <form
            className="recovery-form"
            onSubmit={submit(async (f) => {
              const d = await api(places, 'POST', {
                action: 'import',
                csv: businessCsv,
                mapping: f,
              })
              await refresh()
              return d.added + ' businesses saved, ' + d.duplicates + ' duplicates.'
            })}
          >
            <label>
              CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (f && f.size <= 128000) setBusinessCsv(await f.text())
                  else {
                    setBusinessCsv('')
                    setMsg('Choose a CSV under 128 KB.')
                  }
                }}
              />
            </label>
            {['name', 'country', 'city', 'category', 'source', 'website'].map((k) => (
              <Field key={k} name={k} label={k + ' column'} defaultValue={k} />
            ))}
            <button disabled={busy || !businessCsv} className="btn-secondary">
              Import businesses
            </button>
          </form>
        </details>
      </section>
      <section className="card">
        <h2 id="authorized-contacts" className="section-title">
          Authorized contacts
        </h2>
        {contactBusiness && !selected && (
          <div>
            <p>
              {contactBusiness.name} ·{' '}
              {candidates.length
                ? candidates.length +
                  ' contact matches. Check the source and permission before drafting.'
                : 'No licensed business contact available. You can add an authorized contact below.'}
            </p>
            {candidates.some((c) => c.provider === 'Overture Maps') && (
              <p>
                <a href="/data-licenses/Overture.txt" target="_blank" rel="noreferrer">
                  Overture sources and notices
                </a>
              </p>
            )}
            {candidates.map((c) => (
              <p key={c.email}>
                {c.email} · {c.kind} · {c.verification} · {c.source} · Source date{' '}
                {c.observedAt || 'unknown'}{' '}
                {c.license === 'CDLA-Permissive-2.0' && (
                  <a
                    href="/data-licenses/CDLA-Permissive-2.0.txt"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Data license
                  </a>
                )}{' '}
                {c.saved ? 'Already reviewed in this workspace' : <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => setCandidate(c)}
                >
                  Use for review
                </button>}
              </p>
            ))}
            <button
              className="btn-secondary"
              type="button"
              onClick={() => {
                setContactBusiness(null)
                setCandidate(null)
                setCandidates([])
              }}
            >
              Clear business selection
            </button>
          </div>
        )}
        <form
          className="recovery-form"
          key={selected?.id || [contactBusiness?.id, candidate?.email].join('/')}
          onSubmit={submit(async (f) => {
            const edit = Boolean(selected)
            const result = await update(
              edit ? 'PATCH' : 'POST',
              edit ? { ...f, id: selected.id, action: 'correct' } : f,
            )
            setSelected(null)
            setContactBusiness(null)
            setCandidate(null)
            setCandidates([])
            return result.duplicates
              ? 'This address is already on file or suppressed after deletion.'
              : 'Contact saved for review.'
          })}
        >
          {fields
            .filter((k) => k !== 'kind')
            .map((k) => (
              <Field
                key={k}
                name={k}
                label={k === 'source' ? 'Authorized source' : k}
                defaultValue={
                  selected?.[k] ??
                  ({
                    business: contactBusiness?.name,
                    country: contactBusiness?.country,
                    email: candidate?.email,
                    source: candidate?.source,
                  }[k] ||
                    '')
                }
              />
            ))}
          <label>
            Linked business
            <select
              className="input"
              name="businessId"
              defaultValue={
                selected ? selected.business_id || '' : contactBusiness?.id || ''
              }
            >
              <option value="">No saved business selected</option>
              {selected?.business_id &&
                !saved.some((b) => b.id === selected.business_id) && (
                  <option value={selected.business_id}>{selected.business}</option>
                )}
              {saved.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.city} · {b.country}
                </option>
              ))}
            </select>
          </label>
          <label>
            Contact type
            <select
              className="input"
              name="kind"
              defaultValue={selected?.kind || candidate?.kind || 'unknown'}
            >
              <option>unknown</option>
              <option>general</option>
              <option>individual</option>
            </select>
          </label>
          <button className="btn-secondary" disabled={busy}>
            {selected ? 'Save correction' : 'Add contact'}
          </button>
          {selected && (
            <button
              className="btn-secondary"
              type="button"
              onClick={() => setSelected(null)}
            >
              Cancel edit
            </button>
          )}
        </form>
        <details>
          <summary>Import CSV</summary>
          <form
            className="recovery-form"
            onSubmit={submit(async (f) => {
              const mapping = Object.fromEntries([...fields,"businessId"].map((k) => [k, f[k] || k]))
              const d = await update('POST', { csv, mapping })
              return d.added + ' imported, ' + d.duplicates + ' duplicates.'
            })}
          >
            <label>
              CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (file && file.size <= 128000) setCsv(await file.text())
                  else {
                    setCsv('')
                    setMsg('Choose a CSV under 128 KB.')
                  }
                }}
              />
            </label>
            <p>Optional businessId links an authorized contact to the saved record shown under Review website. The name and country must match.</p>
            {[...fields,"businessId"].map((k) => (
              <Field key={k} name={k} label={k + ' column'} defaultValue={k} />
            ))}
            <button disabled={busy || !csv} className="btn-secondary">
              Import for review
            </button>
          </form>
        </details>
        {readErrors.contacts ? (
          <p role="alert">{readErrors.contacts}</p>
        ) : people.length ? (
          people
            .filter((p) =>
              (p.business + ' ' + p.email).toLowerCase().includes(search.toLowerCase()),
            )
            .map((p) => (
              <details key={p.id}>
                <summary>
                  {p.business} · {p.email} · {p.reviewed_at ? 'Reviewed' : 'Needs review'}
                </summary>
                <p>
                  {p.country} · {p.kind} · Source {p.source} · Updated{' '}
                  {new Date(p.refreshed_at).toLocaleDateString()} · Email verification{' '}
                  {p.verificationStatus.replaceAll('_',' ')} {p.verification && ' · '+p.verification.provider+' · '+new Date(p.verification.checked_at).toLocaleDateString()} · {p.eligibility.replaceAll('_', ' ')}
                </p>
                {coverage?.verificationConfigured && p.kind==='general' && ['eligible','country_not_enabled'].includes(p.eligibility) && ['not_verified','expired'].includes(p.verificationStatus) && (
                  <form key={p.email + coverage.verificationProvider} onSubmit={submit(async()=>{
                    await api(contacts+'/verify','POST',{id:p.id,email:p.email,provider:coverage.verificationProvider,validationAuthorized:true})
                    await refresh()
                    setCoverage(await api(places+'?regions=1'))
                    return 'Validation recorded. Permission is unchanged.'
                  })}>
                    <label><input type="checkbox" required/> I have permission to share this address with {coverage.verificationProvider} for validation.</label>
                    <button className="btn-secondary" disabled={busy}>Check mailbox</button>
                  </form>
                )}
                {p.eligibility === 'eligible' &&
                  (!campaignId || p.campaignIds?.includes(campaignId)) && (
                    <Link
                      href={
                        '/dashboard/emails?contact=' +
                        p.id +
                        (campaignId ? '&campaign=' + campaignId : '')
                      }
                    >
                      Draft for a campaign
                    </Link>
                  )}
                <form
                  className="recovery-form"
                  onSubmit={submit(async (f) => {
                    await update('PATCH', {
                      id: p.id,
                      action: 'approve',
                      permission: f.permission,
                      relationshipConfirmed: f.relationship === 'on',
                    })
                    return 'Review recorded.'
                  })}
                >
                  <Field name="permission" label="Evidence of permission" minLength={12} />
                  <label>
                    <input type="checkbox" name="relationship" required />I confirmed the
                    business relationship and permission to contact this address.
                  </label>
                  <button className="btn-secondary" disabled={busy}>
                    Approve contact
                  </button>
                </form>
                <button className="btn-secondary" onClick={() => setSelected(p)}>
                  Correct
                </button>{' '}
                <button
                  className="btn-secondary"
                  onClick={() =>
                    act(async () => {
                      await update('PATCH', { id: p.id, action: 'suppress' })
                    })
                  }
                >
                  Suppress
                </button>{' '}
                <button
                  className="btn-secondary"
                  onClick={() => {
                    if (
                      window.confirm('Delete this contact and associated message history?')
                    )
                      act(async () => {
                        await update('DELETE', { id: p.id })
                      })
                  }}
                >
                  Delete
                </button>
              </details>
            ))
        ) : (
          <p>No contacts on file.</p>
        )}
        {morePeople && (
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const d = await api(contacts + '?page=' + Math.floor(people.length / 50))
                setPeople([...people, ...d.contacts])
                setMorePeople(d.hasMore)
                return 'Loaded another page.'
              })
            }
          >
            Load more contacts
          </button>
        )}
      </section>
    </div>
  )
}

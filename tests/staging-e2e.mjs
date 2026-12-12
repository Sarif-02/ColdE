// Hermetic integration harness. Real local PostgreSQL and PostgREST, simulated Auth and mailbox.
// Use the operator tool paths in SETUP.md. No hosted accounts or environment files are used.
import { encryptSender } from '../lib/recovery/security.mjs'
import assert from 'node:assert/strict'
import http from 'node:http'
import net from 'node:net'
import { randomUUID, randomBytes, createHmac } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, readdir, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn, execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import { chromium } from 'playwright-core'
const { default: EmbeddedPostgres } = await import(
  process.env.COLDE_TEST_EMBEDDED_MODULE
    ? pathToFileURL(process.env.COLDE_TEST_EMBEDDED_MODULE).href
    : 'embedded-postgres'
)
const dir = await mkdtemp(join(tmpdir(), 'colde-e2e-')),
  app = 'http://127.0.0.1:3491',
  api = 'http://127.0.0.1:3492'
const secret = randomBytes(32).toString('hex'),
  pass = randomBytes(18).toString('hex')
const portProbe = net.createServer()
await new Promise((ok,fail)=>portProbe.once('error',fail).listen(0,'127.0.0.1',ok))
const dbPort = portProbe.address().port, restPort = 3493
await new Promise(ok=>portProbe.close(ok))
let clusterStarted = false
const cluster = new EmbeddedPostgres({
  databaseDir: join(dir, 'db'),
  user: 'postgres',
  password: pass,
  port: dbPort,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onLog: () => {},
  onError: () => {},
})
const jwt = (payload) => {
  const raw = [{ alg: 'HS256', typ: 'JWT' }, payload]
    .map((v) => Buffer.from(JSON.stringify(v)).toString('base64url'))
    .join('.')
  return (
    raw + '.' + createHmac('sha256', secret).update(raw).digest('base64url')
  )
}
const testKey = (role) =>
  jwt({ role, exp: Math.floor(Date.now() / 1000) + 3600 })
const sessions = new Map(),
  accounts = new Map()
const children = []
let browser, server, db
let rejectModel = false, sawSummary = false, handoffs = 0, threadReads = 0
const missingWriterObjects = new Map()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function ready(url) {
  for (let n = 0; n < 90; n++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(1500) })
      if (r.ok) return
    } catch {}
    await sleep(500)
  }
  throw Error('Fixture failed to start: ' + url)
}
function start(bin, args, env) {
  const proc = spawn(bin, args, {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ...env },
  })
  children.push(proc)
  proc.stdout.resume()
  if (bin === process.execPath) proc.stderr.pipe(process.stderr)
  else proc.stderr.resume()
  return proc
}
try {
  await cluster.initialise()
  await cluster.start()
  clusterStarted = true
  db = cluster.getPgClient()
  await db.connect()
  await db.query(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,created_at timestamptz default now());
 create function auth.uid() returns uuid language sql stable as $$select (nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub')::uuid$$;`)
  await db.query('grant usage on schema auth to authenticated')
  await db.query(
    await readFile(
      new URL('../supabase/bootstrap/fresh.sql', import.meta.url),
      'utf8',
    ),
  )
  const migrations = new URL('../supabase/migrations/', import.meta.url)
  for (const file of (await readdir(migrations)).sort())
    await db.query(await readFile(new URL(file, migrations), 'utf8'))
  start(process.env.COLDE_TEST_POSTGREST || 'postgrest', [], {
    PGRST_DB_URI:
      'postgres://postgres:' + pass + '@127.0.0.1:' + dbPort + '/postgres',
    PGRST_DB_SCHEMAS: 'public',
    PGRST_DB_ANON_ROLE: 'anon',
    PGRST_JWT_SECRET: secret,
    PGRST_SERVER_HOST: '127.0.0.1',
    PGRST_SERVER_PORT: String(restPort),
    PGRST_OPENAPI_MODE: 'follow-privileges',
  })
  await ready('http://127.0.0.1:' + restPort + '/')
  server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, api)
      res.setHeader('Access-Control-Allow-Origin', app)
      res.setHeader(
        'Access-Control-Allow-Headers',
        req.headers['access-control-request-headers'] || '*',
      )
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET,HEAD,POST,PATCH,DELETE,OPTIONS',
      )
      res.setHeader('Access-Control-Expose-Headers', 'Content-Range')
      if (req.method === 'OPTIONS') {
        res.writeHead(204)
        res.end()
        return
      }
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const raw = Buffer.concat(chunks)
      if (missingWriterObjects.has(url.pathname)) {
        res.writeHead(404, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(missingWriterObjects.get(url.pathname)))
        return
      }
      if (url.pathname.startsWith('/rest/v1/')) {
        const headers = { ...req.headers }
        delete headers.host
        delete headers.connection
        delete headers['content-length']
        const upstream = await fetch(
          'http://127.0.0.1:' + restPort + url.pathname.slice(8) + url.search,
          { method: req.method, headers, body: raw.length ? raw : undefined },
        )
        res.statusCode = upstream.status
        for (const k of ['content-type', 'content-range', 'preference-applied'])
          if (upstream.headers.has(k)) res.setHeader(k, upstream.headers.get(k))
        const payload = Buffer.from(await upstream.arrayBuffer())
        if (!upstream.ok) {
          let detail
          try {
            detail = JSON.parse(payload.toString())
          } catch {}
          console.info(
            'Fixture database',
            req.method,
            url.pathname,
            upstream.status,
            detail?.code,
            detail?.message,
          )
        }
        res.end(payload)
        return
      }
      const data = raw.length ? JSON.parse(raw) : {},
        token = req.headers.authorization?.slice(7)
      const send = (code, result) => {
        res.writeHead(code, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(result))
      }
      if (url.pathname === '/fixture/page') {
        res.writeHead(200, {'Content-Type':'text/html'})
        res.end('<html><body>Harbor Example Studio builds Lantern catalogues.</body></html>')
        return
      }
      if (url.pathname === '/fixture/gemini') {
        if (rejectModel) return send(429,{})
        const prompt = data.contents[0].parts[0].text
        let output
        if (prompt.includes('Extract only facts') && prompt.includes('builds Lantern catalogues'))
          output={publishedName:['Harbor Example Studio'],services:['Building catalogues'],skills:[],technologies:[],projects:['Lantern catalogues'],industries:[],highlights:[],businessValue:[]}
        else {
          sawSummary=prompt.includes('Portfolio/Work:') && prompt.includes('Lantern catalogues')
          output={subject:'Requested example',body:'Here is the catalogue you requested.'}
        }
        return send(200,{candidates:[{content:{parts:[{text:JSON.stringify(output)}]}}]})
      }
      if(url.pathname==='/fixture/validation'){
        if(token!=='fixture-validation'||data.email!=='team@example.test')return send(403,{})
        return send(200,{result:{verdict:'Valid'}})
      }
      if(url.pathname==='/fixture/metadata'){
        if(token!=='fixture-token')return send(403,{})
        threadReads++
        return send(200,{id:'fixture-thread',messages:[
          {id:'fixture-message',internalDate:'100',labelIds:['SENT']},
          {id:'fixture-reply',internalDate:'110',payload:{headers:[{name:'From',value:'Fixture <team@example.test>'}]}}
        ]})
      }
      if (url.pathname === '/fixture/mail') {
        const mime=Buffer.from(data.raw,'base64url').toString()
        if (token!=='fixture-token' || !mime.includes('To: team@example.test')) return send(403,{})
        handoffs++
        return send(200,{id:'fixture-message',threadId:'fixture-thread'})
      }
      if (url.pathname === '/auth/v1/signup') {
        if (!data.email?.endsWith('@example.test'))
          return send(400, { message: 'Fixture domain required' })
        const id = randomUUID(),
          user = {
            id,
            email: data.email,
            role: 'authenticated',
            aud: 'authenticated',
            user_metadata: data.data || {},
            app_metadata: { provider: 'email' },
            created_at: new Date().toISOString(),
            email_confirmed_at: new Date().toISOString(),
          }
        await db.query(
          'insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',
          [id, data.email, data.data || {}],
        )
        accounts.set(user.email, { user, password: data.password })
        return send(200, user)
      }
      if (url.pathname === '/auth/v1/token') {
        const account = accounts.get(data.email)
        if (!account || account.password !== data.password)
          return send(400, { message: 'Invalid credentials' })
        const now = Math.floor(Date.now() / 1000),
          access = jwt({
            sub: account.user.id,
            email: data.email,
            role: 'authenticated',
            aud: 'authenticated',
            iat: now,
            exp: now + 3600,
            session_id: randomUUID(),
          })
        sessions.set(access, account.user)
        return send(200, {
          access_token: access,
          refresh_token: randomUUID(),
          token_type: 'bearer',
          expires_in: 3600,
          expires_at: now + 3600,
          user: account.user,
        })
      }
      if (req.method === 'GET' && url.pathname.startsWith('/auth/v1/admin/users/') &&
          token === env.SUPABASE_SERVICE_ROLE_KEY) {
        const account = [...accounts.values()].find(a => a.user.id === url.pathname.split('/').pop())
        return account ? send(200, account.user) : send(404, {})
      }
      if (
        req.method === 'DELETE' &&
        url.pathname.startsWith('/auth/v1/admin/users/') &&
        token === env.SUPABASE_SERVICE_ROLE_KEY
      ) {
        const uid = url.pathname.split('/').pop(),
          account = [...accounts.values()].find((a) => a.user.id === uid)
        if (!account) return send(404, { message: 'Account missing' })
        await db.query('delete from auth.users where id=$1', [uid])
        accounts.delete(account.user.email)
        return send(200, account.user)
      }
      if (url.pathname === '/auth/v1/user' && sessions.has(token))
        return send(200, sessions.get(token))
      if (url.pathname === '/auth/v1/logout') return send(200, {})
      return send(401, { message: 'Fixture authentication required' })
    } catch {
      res.writeHead(500)
      res.end('Fixture request failed')
    }
  })
  await new Promise((ok, fail) =>
    server.once('error', fail).listen(3492, '127.0.0.1', ok),
  )
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: api,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: testKey('anon'),
    SUPABASE_SERVICE_ROLE_KEY: testKey('service_role'),
    NEXT_PUBLIC_APP_URL: app,
    CRON_SECRET: secret,
    UNSUBSCRIBE_SECRET: secret,
    SENDER_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    APPROVED_DELIVERY_COUNTRIES: 'GB,US',
    NEXT_TELEMETRY_DISABLED: '1',
  }
  for (const key of [
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GEMINI_API_KEY',
    'GEMINI_MODEL',
    'SMTP_ALLOWED_HOSTS',
    'OSM_GEOCODER_URL',
    'OSM_OVERPASS_URL',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'BOUNCE_RELAY_SECRET',
    'GMAIL_REPLY_SYNC',
    'SENDGRID_VALIDATION_API_KEY',
    'ZEROBOUNCE_API_KEY',
    'ZEROBOUNCE_OPERATOR_ID',
    'MAILBOX_VALIDATION_PROVIDER',
    'MAILBOX_VALIDATION_DAILY_MAX',
    'OVERTURE_SNAPSHOT',
  ])
    env[key] = ''
  const pilot = resolve('.local-data/overture-pilot.json')
  if (existsSync(pilot)) env.OVERTURE_SNAPSHOT=pilot
  env.GMAIL_REPLY_SYNC='true'
  env.GMAIL_METADATA_APPROVED='true'
  env.SENDGRID_VALIDATION_API_KEY='fixture-validation'
  env.GEMINI_API_KEY='fixture'
  env.NODE_OPTIONS='--require "'+resolve('tests/fixture-providers.cjs').replaceAll('\\','/')+'"'
  start(
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'dev',
      '--webpack',
      '--hostname',
      '127.0.0.1',
      '--port',
      '3491',
    ],
    env,
  )
  await ready(app)
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.COLDE_TEST_BROWSER || undefined,
    args: ['--disable-background-networking'],
  })
  const page = await browser.newPage()
  await page.route('**/*', (route) =>
    [app, api].includes(new URL(route.request().url()).origin)
      ? route.continue()
      : route.abort(),
  )
  const anon = await page.request.get(app + '/api/contacts')
  assert.equal(anon.status(), 401)
  const email = 'owner@example.test',
    password = 'local-fixture-password'
  await page.goto(app + '/signup')
  const inputs = page.locator('form input')
  await inputs.nth(0).fill('Fixture Owner')
  await inputs.nth(1).fill('Fixture Studio')
  await page.locator('input[type=email]').fill(email)
  await page.locator('input[type=password]').nth(0).fill(password)
  await page.locator('input[type=password]').nth(1).fill(password)
  await page.locator('form button[type=submit]').click()
  await page.waitForFunction(() =>
    document.body.innerText.toLowerCase().includes('check your inbox'),
  )
  await page.goto(app + '/login')
  await page.locator('input[type=email]').fill(email)
  await page.locator('input[type=password]').fill(password)
  await page.locator('form button[type=submit]').click()
  await page.waitForURL('**/dashboard')
  const call = async (path, method = 'GET', body) => {
    const r = await page.request.fetch(app + path, { method, data: body, timeout: 90000 })
    const d = await r.json()
    assert.ok(r.ok(), path + ' ' + r.status() + ' ' + JSON.stringify(d))
    return d
  }
  const fixtureOwner = accounts.get(email).user
  assert.equal((await call('/api/health')).subscriptionStatus, 'pending')
  assert.equal((await call('/api/billing')).access, false)
  const adminPath = '/api/admin/beta'
  const redeemPath = '/api/beta/redeem'
  const assertBetaDenied = async (path, data) => assert.equal((await page.request.post(app + path, { data })).status(), 403)
  await assertBetaDenied(adminPath, { action:'grant', id:fixtureOwner.id, days:30 })
  await assertBetaDenied('/api/billing', { action:'trial_plan', plan:'growth' })
  await db.query('select colde_trial($1)', [fixtureOwner.id])
  await assertBetaDenied('/api/portfolio', { url:'https://portfolio.example.test/unauthorized' })
  await assertBetaDenied('/api/writer/generate', { emailType:'ai' })
  await assertBetaDenied('/api/campaigns/discovery', { action:'prepare' })
  const adminPage = await browser.newPage()
  const adminEmail = 'admin@example.test'
  await adminPage.request.post(api + '/auth/v1/signup', { data: { email:adminEmail, password } })
  const adminId = accounts.get(adminEmail).user.id
  await db.query("update profiles set role='admin' where id=$1", [adminId])
  await adminPage.goto(app + '/login')
  await adminPage.locator('input[type=email]').fill(adminEmail)
  await adminPage.locator('input[type=password]').fill(password)
  await adminPage.locator('form button[type=submit]').click()
  await adminPage.waitForURL('**/dashboard')
  const adminCall = async data => {
    const r = await adminPage.request.fetch(app + adminPath, data ? { method:'POST', data } : {})
    const result = await r.json()
    assert.ok(r.ok(), result.error)
    return result
  }
  const wrongInvite = await adminCall({ action:'invite', email:'other@example.test', days:30 })
  await assertBetaDenied(redeemPath, {code:wrongInvite.code})
  await adminCall({ action:'cancel', id:wrongInvite.reference })
  const invite = await adminCall({ action:'invite', email, days:30 })
  const redeems = await Promise.all([1,2].map(() => page.request.post(app + redeemPath, {data:{code:invite.code}})))
  assert.deepEqual(redeems.map(r => r.status()).sort(), [200,403])
  assert.equal((await call('/api/billing')).subscription.plan, 'beta')
  assert.equal((await call('/api/sender/connect')).allowed, false)
  await assertBetaDenied('/api/sender/connect', { action: 'connect' })
  const deniedGmail = await page.request.get(app+'/api/gmail/connect?replies=1', {maxRedirects:0})
  assert.match(deniedGmail.headers().location,/settings\?error=gmail_access/)
  assert.equal((await call('/api/health')).monthlyLimit, 0)
  await adminCall({ action:'revoke', id:fixtureOwner.id })
  assert.equal((await call('/api/billing')).access, false)
  await assertBetaDenied('/api/writer/generate', { emailType:'ai' })
  await adminCall({ action:'grant', id:fixtureOwner.id, days:30 })
  assert.equal((await adminCall()).users.find(u => u.id === fixtureOwner.id).subscription.status, 'active')
  await adminPage.close()
  await db.query('delete from auth.users where id=$1',[adminId])
  console.log('PASS · verified beta invitations, replay race, admin grant and revoke, trial denial')
  await page.goto(app+'/dashboard/portfolio')
  await page.getByRole('button',{name:'Add link',exact:true}).click()
  await page.getByPlaceholder('https://yourportfolio.com').fill('portfolio.example.test/work#top')
  await page.locator('form button[type=submit]').click()
  await page.getByText(/Scan completed/i).waitFor()
  const stored=(await db.query('select * from portfolio_links')).rows[0]
  assert.equal(stored.url,'https://portfolio.example.test/work')
  assert.match(stored.ai_summary,/Lantern catalogues/)
  const rescan = page.waitForResponse(r => r.url().includes('/api/portfolio/scan') && r.request().method() === 'POST')
  await page.getByRole('button', {name:'Rescan',exact:true}).click()
  assert.ok((await rescan).ok())
  await page.getByText(/Scan completed/i).waitFor()
  assert.notEqual((await db.query('select scan_task_id from portfolio_links where id=$1',[stored.id])).rows[0].scan_task_id,stored.scan_task_id)
  assert.equal((await db.query('select status from colde_tasks where id=$1',[stored.scan_task_id])).rows[0].status,'completed')
  assert.equal((await page.request.post(app+'/api/portfolio',{data:{url:stored.url}})).status(),409)
  assert.equal((await page.request.post(app+'/api/portfolio',{data:{url:'file:///sample'}})).status(),400)
  await page.goto(app+'/dashboard/emails')
  await page.getByRole('button',{name:'Preview',exact:true}).click()
  await page.getByText('Here is the catalogue you requested.',{exact:true}).last().waitFor()
  assert.ok(sawSummary)
  console.log('PASS · portfolio form, canonical duplicate, persisted scan, extracted HTML, structured fixture summary and writer prompt')
  // Simulate a browser closing after saving the link. The cron worker resumes its persistent task.
  const orphan = await call('/api/portfolio','POST',{url:'https://portfolio.example.test/interrupted'})
  const worker = await page.request.post(app+'/api/jobs',{headers:{Authorization:'Bearer '+secret}})
  assert.equal(worker.status(),200)
  assert.equal((await db.query('select scan_status from portfolio_links where id=$1',[orphan.id])).rows[0].scan_status,'completed')
  missingWriterObjects.set('/rest/v1/rpc/colde_queue_portfolio',{code:'PGRST202',message:'Missing portfolio queue'})
  await db.query('grant insert(user_id,label,url) on portfolio_links to authenticated')
  const legacyLink=await call('/api/portfolio','POST',{url:'https://portfolio.example.test/legacy',label:'Portfolio'})
  assert.ok(legacyLink.id && legacyLink.warning)
  await db.query('revoke insert(user_id,label,url) on portfolio_links from authenticated')
  missingWriterObjects.clear()
  missingWriterObjects.set('/rest/v1/colde_contacts',{code:'PGRST205',message:'Missing contacts'})
  const unavailable=await page.request.get(app+'/api/contacts')
  const failure=await unavailable.json()
  assert.equal(failure.code,'DATABASE_MIGRATION_REQUIRED')
  assert.ok(failure.requestId)
  missingWriterObjects.clear()
  missingWriterObjects.set('/rest/v1/rpc/colde_diagnostics',{code:'PGRST202',message:'Missing diagnostic RPC'})
  assert.ok((await call('/api/health')).problems.some(p=>p.code==='DATABASE_MIGRATION_REQUIRED'))
  missingWriterObjects.clear()
  console.log('PASS · abandoned scan resumed by HTTP worker, legacy save and missing-schema diagnostics')
  const billing = await call('/api/billing')
  assert.equal(billing.subscription.plan, 'beta')
  assert.equal(billing.beta.ai.used, 4)
  // The separate delivery fixture needs a non-beta plan and more than one campaign.
  await db.query("update colde_subscriptions set plan='growth' where user_id=$1", [fixtureOwner.id])
  assert.equal((await call('/api/billing')).subscription.plan, 'growth')
  await page.goto(app + '/dashboard/discovery')
  if (env.OVERTURE_SNAPSHOT) {
    await page.locator('select[name=websiteStatus]').selectOption('all')
    await page.locator('select[name=category]').selectOption('Bakery')
    await page.locator('form select[name=provider]').selectOption('overture')
    await page.locator('form select[name=country]').first().selectOption('GB')
    await page.getByLabel('City',{exact:true}).first().fill('Bristol')
    await page.getByRole('button',{name:'Search',exact:true}).click()
    await page.getByText(/5 matching businesses/).waitFor()
    await page.getByRole('button',{name:'Bookmark',exact:true}).first().click()
    await page.getByText(/0 linked contacts/).waitFor()
    missingWriterObjects.set('/rest/v1/rpc/colde_rate',{code:'PGRST202',message:'Missing shared limiter'})
    const legacyPilot=await call('/api/finder/businesses','POST',{provider:'overture',country:'GB',city:'Bristol',category:'Bakery',websiteStatus:'all'})
    assert.equal(legacyPilot.total,5);assert.ok(legacyPilot.notice)
    missingWriterObjects.clear()
    console.log('PASS · attributed Overture pilot through authenticated discovery form, durable job, classification and bookmark')
  }
  let installedRegion
  if (process.env.COLDE_TEST_REGION) {
    const region = JSON.parse(await readFile(process.env.COLDE_TEST_REGION, 'utf8'))
    installedRegion = region
    await page.locator('select[name=websiteStatus]').selectOption('all')
    const restaurants = region.places.filter(row => row.category === 'Restaurant').length
    assert.ok(restaurants > 50)
    const args = [resolve('scripts/import-overture.mjs'), process.env.COLDE_TEST_REGION, api, '--coverage']
    const options = { env: { ...process.env, OVERTURE_IMPORT_URL: api, OVERTURE_IMPORT_SERVICE_KEY: testKey('service_role') } }
    await promisify(execFile)(process.execPath, args, options)
    await promisify(execFile)(process.execPath, args, options)
    assert.equal((await call('/api/health')).providers.overture, true)
    assert.equal((await db.query('select count(*)::int n from colde_overture_places')).rows[0].n, region.places.length)
    await page.locator('form select[name=provider]').selectOption('overture')
    await page.locator('form select[name=country]').first().selectOption(region.country)
    await page.getByLabel('City',{exact:true}).first().fill(region.city)
    await page.locator('form select[name=category]').selectOption('Restaurant')
    await page.getByRole('button',{name:'Search',exact:true}).click()
    const more = page.getByRole('button',{name:'Load more search results'})
    await more.waitFor()
    await more.click()
    await page.waitForFunction(() => document.querySelectorAll('button').length>0 &&
      [...document.querySelectorAll('button')].filter(b=>b.textContent==='Bookmark').length>50)
    assert.equal(await page.getByRole('button',{name:'Bookmark',exact:true}).count(), Math.min(100,restaurants))
    console.log('PASS · real regional import, repeat import and two authenticated browser pages')
  }
  await page.getByLabel('business', { exact: true }).fill('Fixture bakery')
  await page.getByLabel('email', { exact: true }).fill('team@example.test')
  await page.locator('form input[name=country]:visible').last().fill('GB')
  await page
    .getByLabel('Authorized source', { exact: true })
    .fill('client agreement')
  await page.getByRole('button', { name: 'Add contact', exact: true }).click()
  await page.getByText(/Fixture bakery · team@example.test/).waitFor()
  const record = (await call('/api/contacts')).contacts[0]
  const denied = await page.request.post(app + '/api/emails/manual', {
    data: {
      recipientEmail: record.email,
      subject: 'Subject',
      body: 'Body',
      approved: true,
      purpose: 'client_service',
    },
  })
  assert.equal(denied.status(), 422)
  await call('/api/contacts', 'PATCH', {
    id: record.id,
    action: 'approve',
    relationshipConfirmed: true,
    permission: 'Customer requested this information',
  })
  const imported = await call('/api/contacts', 'POST', {
    csv: 'email,business,country,source\nteam@example.test,Fixture bakery,GB,agreement',
  })
  assert.equal(imported.duplicates, 1)
  const another = await call('/api/contacts','POST',{
    csv:'email,business,country,source\nsecond@example.test,Second bakery,GB,Signed request',
  })
  assert.equal(another.added,1)
  const second = (await call('/api/contacts')).contacts.find(row=>row.email==='second@example.test')
  assert.equal(second.source,'Signed request')
  assert.equal(second.eligibility,'needs_review')
  if (env.OVERTURE_SNAPSHOT) {
    const b=(await call('/api/finder/businesses')).businesses[0]
    const contactCsv='email,business,country,source,businessId,permission\nlinked@example.test,"'+b.name.replaceAll('"','""')+'",'+b.country+',Contract,'+b.id+',forged'
    assert.equal((await call('/api/contacts','POST',{csv:contactCsv})).added,1)
    const linked=(await call('/api/contacts')).contacts.find(c=>c.email==='linked@example.test')
    assert.equal(linked.business_id,b.id)
    assert.equal(linked.eligibility,'needs_review')
    await call('/api/contacts','DELETE',{id:linked.id})
    const correction={id:second.id,action:'correct',email:second.email,businessId:b.id,country:b.country,source:'Signed request',kind:'general'}
    assert.equal((await page.request.patch(app+'/api/contacts',{data:{...correction,business:'Wrong business'}})).status(),422)
    await call('/api/contacts','PATCH',{...correction,business:b.name})
    assert.equal((await call('/api/contacts?id='+second.id)).contacts[0].business_id,b.id)
  }
  await call('/api/contacts','DELETE',{id:second.id})
  const preview = await call('/api/writer/generate', 'POST', {
    emailType: 'manual',
    manualSubject: 'Requested menu',
    manualTemplate: 'Hello {{business_name}}',
    businessName: 'Fixture bakery',
  })
  assert.equal(preview.body, 'Hello Fixture bakery')
  assert.ok(preview.taskId)
  const payload = {
    recipientEmail: record.email,
    subject: preview.subject,
    body: preview.body,
    approved: true,
    purpose: 'client_service',
  }
  assert.equal((await call('/api/emails/manual', 'POST', payload)).added, 1)
  assert.equal(
    (await call('/api/emails/manual', 'POST', payload)).duplicates,
    1,
  )
  const cron = await page.request.get(app + '/api/scheduler?dry_run=1', {
    headers: { Authorization: 'Bearer ' + secret },
  })
  assert.ok(cron.ok())
  const dryRun = await cron.json()
  assert.equal(dryRun.results[0].reason, 'sender_disconnected')
  assert.equal(dryRun.sent, 0)
  assert.equal(dryRun.dry_run, true)
  assert.equal((await call('/api/health')).diagnostics.workers.scheduler, undefined)
  assert.equal((await page.request.get(app + '/api/scheduler')).status(), 401)
  const owner = accounts.get(email).user.id
  const weekdayCols=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(d=>'send_'+d)
  const open = new Date(Date.now()-3600000).toISOString().slice(11,16), close = new Date(Date.now()+3600000).toISOString().slice(11,16)
  const campaign=(await db.query("insert into campaigns(user_id,name,status,daily_limit,duration_start,timezone,send_time_start,send_time_end,"+weekdayCols.join(',')+") values($1,'Fixture campaign','active',2,current_date-1,'UTC',$2,$3,true,true,true,true,true,true,true) returning id",[owner,open,close])).rows[0].id
  const approvedPayload = {...payload,campaignId:campaign}
  if(installedRegion){
    await db.query('update campaigns set country=$1,city=$2,niche=$3 where id=$4',[installedRegion.country,installedRegion.city,'Restaurant',campaign])
    const selection={provider:'overture',country:installedRegion.country,city:installedRegion.city,category:'Restaurant'}
    const found=await call('/api/finder/businesses','POST',selection)
    assert.ok(found.businesses.every(b=>b.classification.status!=='independent_website'))
    if(selection.country==='US' && selection.city==='New York'){
      assert.equal(found.total,171); assert.equal(found.counts.independent_website,113)
      assert.equal(found.counts.unconfirmed,108); assert.equal(found.counts.social_media_only,63)
      const seen=new Set(found.businesses.map(b=>b.source_id))
      let after=found.nextCursor.id
      while(after) {
        const {rows:[{page:chunk}]}=await db.query('select colde_opportunity_page($1,$2,$3,$4,$5,$6,$7) page',
          [owner,selection.country,selection.city.toLowerCase(),installedRegion.release,selection.category,'opportunity',after])
        for(const row of chunk.rows.slice(0,50)) {
          assert.notEqual(row.status,'independent_website')
          assert.equal(seen.has(row.id),false)
          seen.add(row.id)
        }
        after=chunk.rows.length>50 ? chunk.rows[49].id : null
      }
      assert.equal(seen.size,171)
      console.log('PASS all four opportunity pages, unique IDs, database and search counts')
    }
    if(process.env.COLDE_TEST_CANDIDATES) {
      await db.query(await readFile(process.env.COLDE_TEST_CANDIDATES,'utf8'))
      const {rows:[candidate]}=await db.query("select p.id from colde_overture_contacts k join colde_overture_places p using(country,city_key,release,id) where p.country=$1 and p.website_status='social_media_only' order by p.id limit 1",[selection.country])
      assert.ok(candidate)
      await call('/api/finder/businesses','POST',{action:'save_opportunities',ids:[candidate.id],country:selection.country,city:selection.city,category:'Restaurant',release:installedRegion.release})
      const savedCandidate=(await call('/api/finder/businesses')).businesses.find(b=>b.source_id===candidate.id)
      const contacts=await call('/api/finder/emails','POST',{businessId:savedCandidate.id})
      assert.equal(contacts.results[0].kind,'general')
      assert.equal(contacts.results[0].verification,'unverified')
      assert.ok(contacts.results[0].recordId && contacts.results[0].observedAt)
      console.log('PASS authenticated source-attributed regional contact lookup')
    }
    await page.goto(app+'/dashboard/discovery?campaign='+campaign)
    await page.getByRole('option',{name:'Fixture campaign'}).waitFor({state:'attached'})
    await page.waitForFunction(() => document.querySelector('select[name=city],input[name=city]')?.value)
    assert.equal(await page.locator('select[name=websiteStatus]').inputValue(),'opportunity')
    assert.equal(await page.getByLabel('City',{exact:true}).first().inputValue(),selection.city)
    await page.locator('select[name=country]').first().selectOption(selection.country)
    await page.getByLabel('City',{exact:true}).first().fill(selection.city)
    await page.locator('select[name=category]').selectOption(selection.category)
    await page.getByRole('button',{name:'Search',exact:true}).click()
    const firstResult = page.locator('input[type=checkbox][aria-label^="Select "]').first()
    await firstResult.waitFor()
    if (process.env.COLDE_TEST_SCREENSHOTS) {
      const output = resolve(process.env.COLDE_TEST_SCREENSHOTS)
      await mkdir(output, { recursive: true })
      for (const width of [375,1280]) {
        await page.setViewportSize({ width, height: 900 })
        await firstResult.evaluate(el=>el.closest('p').previousElementSibling.scrollIntoView())
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
        await page.screenshot({path:join(output,'search-results-'+width+'.png')})
      }
    }
    await firstResult.check()
    await page.getByRole('button',{name:/Save 1 selected/}).click()
    await page.getByText(/1 business saved/).waitFor()
    const chosen=found.businesses[0]
    const saved=(await call('/api/finder/businesses')).businesses.find(b=>b.source_id===chosen.source_id)
    assert.ok(saved)
    await call('/api/finder/businesses','POST',{action:'link_campaign',id:saved.id,campaignId:campaign})
    const reviewed=await call('/api/finder/businesses','POST',{action:'review_website',id:saved.id,status:'unconfirmed',
      evidence:'Regional metadata for '+chosen.name+' in '+chosen.city+' requires an independent check.'})
    assert.equal(reviewed.updated,true)
    await call('/api/contacts','PATCH',{action:'correct',id:record.id,email:record.email,kind:'general',business:chosen.name,country:chosen.country,source:'Requested isolated test',businessId:saved.id})
    await call('/api/contacts','PATCH',{action:'approve',id:record.id,relationshipConfirmed:true,permission:'Requested isolated test delivery'})
    const validation='/api/contacts/verify'
    const direct=await call('/api/finder/emails','POST',{businessId:saved.id})
    assert.ok(direct.results.some(c=>c.saved && c.email===record.email))
    assert.equal((await page.request.post(app+validation,{data:{id:record.id}})).status(),400)
    const check = { id:record.id, email:record.email, provider:'SendGrid', validationAuthorized:true }
    assert.equal((await page.request.post(app+validation,{data:{...check,provider:'ZeroBounce'}})).status(),409)
    assert.equal((await page.request.post(app+validation,{data:{...check,email:'old@example.test'}})).status(),409)
    const verified=await call(validation,'POST',check)
    assert.equal(verified.verification.status,'provider_valid')
    assert.equal((await call(validation,'POST',check)).verification.checked_at,verified.verification.checked_at)
    assert.equal((await call('/api/finder/businesses?regions=1')).verificationAttempts,1)
    console.log('PASS · linked workspace mailbox, permission gate and cached validation fixture')
    await page.reload()
    const contactCard=page.locator('details').filter({hasText:record.email}).last()
    await contactCard.locator('summary').first().click()
    await page.getByRole('link',{name:'Draft for a campaign'}).click()
    const previewButton=page.getByRole('button',{name:'Preview',exact:true})
    await previewButton.click()
    await page.getByText('Here is the catalogue you requested.',{exact:true}).last().waitFor()
    assert.equal(await page.locator('#recipientEmail').inputValue(),record.email)
    assert.equal(await page.locator('#niche').inputValue(),selection.category)
    assert.equal(await page.locator('#city').inputValue(),selection.city)
    assert.equal(await page.locator('#campaignSchedule').inputValue(),campaign)
    assert.ok(sawSummary)
    const counts=(await call('/api/finder/businesses?campaigns=1')).campaigns.find(c=>c.id===campaign).counts
    assert.equal(counts.matching,found.total)
    assert.equal(counts.reviewed,1);assert.equal(counts.saved,1);assert.equal(counts.eligible,1);assert.equal(counts.drafts,1)
    console.log('PASS campaign discovery, reviewed test contact and portfolio-based draft', found.total)
    await page.locator('#approvedPurpose').selectOption('requested_information')
    const approval=page.waitForResponse(r=>r.url().endsWith('/api/emails/manual'))
    await page.getByRole('button',{name:'Approve email'}).click()
    assert.equal((await (await approval).json()).added,1)
  } else {
    assert.equal((await call('/api/emails/manual','POST',approvedPayload)).added,1)
  }
  const queuedCampaign=(await call('/api/finder/businesses?campaigns=1')).campaigns.find(c=>c.id===campaign)
  assert.equal(queuedCampaign.counts.drafts,0)
  assert.equal(queuedCampaign.counts.approved,1)
  assert.equal(queuedCampaign.counts.queued,1)
  process.env.SENDER_ENCRYPTION_KEY=env.SENDER_ENCRYPTION_KEY
  const cipher=encryptSender(owner,{access:'fixture-token',refresh:'fixture-refresh',scope:'https://www.googleapis.com/auth/gmail.send',expires:Date.now()+3600000})
  await db.query("select colde_save_sender($1,'owner@example.test','gmail',$2)",[owner,cipher])
  assert.equal((await call('/api/health?dry_run=1')).campaigns[0].decision,'ready')
  assert.equal(handoffs,0)
  const run=await page.request.get(app+'/api/scheduler',{headers:{Authorization:'Bearer '+secret}})
  assert.equal(run.status(),200)
  assert.equal(handoffs,2)
  const processed=(await call('/api/finder/businesses?campaigns=1')).campaigns.find(c=>c.id===campaign)
  assert.equal(processed.counts.accepted,1)
  assert.equal(processed.counts.queued,0)
  const workers = (await call('/api/health')).diagnostics.workers
  assert.ok(Date.parse(workers.scheduler))
  assert.ok(Date.parse(workers.tasks))
  const receipt=(await db.query('select status,message_id,thread_id,email_log_id from colde_jobs where campaign_id=$1',[campaign])).rows[0]
  assert.equal(receipt.status,'sent');assert.equal(receipt.message_id,'fixture-message');assert.equal(receipt.thread_id,'fixture-thread');assert.ok(receipt.email_log_id)
  assert.equal((await db.query('select count(*)::int n from colde_usage')).rows[0].n,2)
  await page.goto(app+'/dashboard')
  await page.getByRole('button',{name:'Check health',exact:true}).click()
  await page.getByText(/Recovery queries succeeded/).waitFor()
  console.log('PASS · campaign-bound approval, read-only dry run, scheduler, controlled Gmail fixture, receipt and usage')
  await page.goto(app+'/dashboard/log')
  await page.getByRole('heading',{name:'Email log'}).waitFor()
  await page.goto(app+'/dashboard/campaigns/new')
  await page.locator('#campaignName').fill('Controlled staging campaign')
  await page.getByRole('button',{name:'Restaurant',exact:true}).click()
  await page.getByRole('button',{name:'United States',exact:true}).click()
  await page.locator('#city').fill('Test pending city')
  await page.getByText('Campaign discovery · manual',{exact:true}).click()
  await page.getByLabel('Save matching Overture businesses').selectOption('weekly')
  await page.getByLabel('Draft language').selectOption('French')
  const nextStep = page.getByRole('button',{name:'Next',exact:true})
  await nextStep.click()
  await page.locator('#briefingWhy').fill('Requested staging portfolio details')
  await page.locator('#briefingOffer').fill('A catalogue for the test workspace')
  for (let step=2; step<=5; step++) await nextStep.click()
  await page.getByRole('button',{name:'Launch campaign',exact:true}).click()
  await page.waitForURL('**/dashboard/campaigns')
  await page.getByRole('heading',{name:'Controlled staging campaign'}).waitFor()
  const createdPlan=(await call('/api/finder/businesses?campaigns=1')).campaigns.find(c=>c.name==='Controlled staging campaign').discovery
  assert.equal(createdPlan.frequency,'weekly')
  assert.equal(createdPlan.state,'waiting_for_region')
  assert.equal(createdPlan.language,'French')
  await page.goto(app+'/dashboard')
  await page.getByRole('button',{name:'Check health',exact:true}).click()
  await page.getByText(/Last workspace run/).waitFor()
  const gmailConfig = await page.request.get(app+'/api/gmail/connect',{maxRedirects:0})
  assert.match(gmailConfig.headers().location,/settings\?error=gmail_config/)
  console.log('PASS · campaign wizard, schedule persistence, health panel, email log and Gmail configuration gate')
  assert.equal((await page.request.post(app+'/api/replies/detect')).status(),409)
  const metadata=encryptSender(owner,{access:'fixture-token',refresh:'fixture-refresh',scope:'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/gmail.metadata',replySync:true,expires:Date.now()+3600000})
  // Simulate a metadata grant on the original sender. New connections must skip old receipts.
  await db.query("update colde_senders set ciphertext=$2 where user_id=$1",[owner,metadata])
  await db.query("insert into colde_jobs(user_id,campaign_id,email,contact_id,subject,body,purpose,parent_job,idempotency_key) select user_id,campaign_id,email,contact_id,subject,body,purpose,id,'reply-check' from colde_jobs where campaign_id=$1 and status='sent'",[campaign])
  assert.equal(threadReads,0)
  const checks = await Promise.all([call('/api/replies/detect','POST'),call('/api/replies/detect','POST')])
  assert.equal(checks[0].repliesFound + checks[1].repliesFound,1)
  assert.equal((await call('/api/replies/detect','POST')).repliesFound,0)
  assert.equal(threadReads,1)
  assert.equal((await db.query("select reason from colde_jobs where idempotency_key='reply-check'")).rows[0].reason,'recipient_replied')
  assert.equal((await call('/api/finder/businesses?campaigns=1')).campaigns.find(c=>c.id===campaign).counts.replies,1)
  assert.equal((await call('/api/sender/connect','POST',{action:'disconnect'})).message,'Sender disconnected.')
  assert.equal((await call('/api/sender/connect')).sender,null)
  await db.query("select colde_save_sender($1,'owner@example.test','gmail',$2)",[owner,cipher])
  console.log('PASS · metadata scope gate, simulated reply, pending follow-up blocked and repeat check')
  await call('/api/contacts', 'PATCH', { id: record.id, action: 'suppress' })
  const health = await call('/api/health')
  assert.equal(health.jobs.sent, 2)
  assert.ok(
    health.tasks.some((t) => t.kind === 'draft' && t.status === 'completed'),
  )
  await call('/api/contacts', 'DELETE', { id: record.id })
  assert.equal((await call('/api/contacts')).contacts.length, 0)
  assert.equal(
    (
      await page.request.post(app + '/api/admin/account', {
        data: { id: accounts.get(email).user.id, role: 'admin' },
      })
    ).status(),
    403,
  )
  if (installedRegion) {
    const fallback = await call('/api/finder/businesses', 'POST', {
      provider: 'osm',
      country: installedRegion.country,
      city: installedRegion.city,
      category: 'Restaurant', websiteStatus:'all',
    })
    assert.match(fallback.notice, /Showing Overture Maps/)
    assert.equal(fallback.businesses.length, 50)
    assert.ok(fallback.businesses.every(b => b.provider === 'Overture Maps'))
  }
  const provider = await page.request.post(app + '/api/finder/businesses', {
    data: { provider: 'osm', country: 'GB', city: 'Outside fixture coverage', category: 'Bakery' },
  })
  assert.equal(provider.status(), 503)
  assert.equal((await provider.json()).code, 'PROVIDER_UNAVAILABLE')
  await call('/api/finder/businesses', 'POST', {
    action: 'import',
    csv: 'name,country,city,category,source\nFixture bakery,GB,Bristol,Bakery,Customer brief',
  })
  assert.equal(
    (await call('/api/finder/businesses')).businesses.find(b=>b.provider==='CSV').classification.status,
    'unconfirmed',
  )
  if (process.env.COLDE_TEST_SCREENSHOTS) {
    const output = resolve(process.env.COLDE_TEST_SCREENSHOTS)
    await mkdir(output, { recursive: true })
    for (const name of ['discovery', 'campaigns', 'billing'])
      for (const theme of ['light', 'dark'])
        for (const width of [375, 1280]) {
          await page.setViewportSize({ width, height: 900 })
          await page.evaluate(
            (t) => localStorage.setItem('colde-theme', t),
            theme,
          )
          await page.goto(app + '/dashboard/' + name, {
            waitUntil: 'networkidle',
          })
          if (name === 'discovery') {
            await page.locator('select[name=websiteStatus]').waitFor()
            await page.locator('div').filter({has: page.locator('details > summary', {hasText:'Review website'})}).last().waitFor()
          }
          if (name === 'campaigns') await page.getByText('Find campaign opportunities').first().waitFor()
          if (name !== 'billing') {
            const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
            assert.ok(fits, name+' overflow at '+width)
          }
          await page.screenshot({
            path: join(output, name + '-' + theme + '-' + width + '.png'),
          })
        }
  }
  if(installedRegion?.city==='New York'){
    const path='/api/campaigns/discovery'
    const plan={country:'US',city:'New York',category:'Restaurant',campaignId:campaign,language:'French',senderCountry:'IN',frequency:'once',websiteStatus:'opportunity',portfolioIds:[]}
    const jobCount=async()=> (await db.query('select count(*) as n from colde_jobs')).rows[0].n
    const before=await jobCount()
    const outside={...plan,city:'Outside fixture'}
    assert.equal((await call(path,'POST',{...outside,action:'prepare'})).state,'pending')
    assert.equal((await call(path,'POST',outside)).state,'waiting_for_region')
    const coverage=await call('/api/finder/businesses?regions=1')
    assert.ok(coverage.requests.some(r=>r.city_key==='outside fixture'))
    const queueUrl = app + '/api/jobs/regions'
    assert.equal((await page.request.get(queueUrl)).status(),401)
    const pending = await page.request.get(queueUrl,{headers:{Authorization:'Bearer '+secret}})
    assert.ok(pending.ok())
    const summary = await pending.json()
    assert.ok(summary.awaitingReview >= 1)
    assert.equal(JSON.stringify(summary).includes('outside fixture'),false)
    assert.ok(summary.due.every(digest => /^[a-f0-9]{64}$/.test(digest)))
    const ny=coverage.regions.find(r=>r.city_key==='new york')
    assert.equal(ny.row_count,767)
    assert.equal(ny.field_counts.email_field,242)
    assert.equal((await call(path,'POST',plan)).state,'processing')
    await call(path,'POST',{action:'continue',campaignId:campaign})
    const worker=await page.request.post(app+'/api/jobs',{headers:{Authorization:'Bearer '+secret}})
    assert.ok(worker.ok())
    const result=(await call('/api/finder/businesses?campaigns=1')).campaigns.find(c=>c.id===campaign)
    assert.equal(result.discovery.state,'completed')
    assert.equal(result.discovery.language,'French')
    assert.equal(result.discovery.matched,171)
    assert.equal(result.counts.saved,171)
    assert.equal(await jobCount(),before)
    console.log('PASS · region request, automatic filtered discovery, continuation and no new mail jobs',result.discovery.matched)
  }
  // Reproduce PostgREST's responses for partially migrated and original projects.
  const writer = '/api/writer/generate'
  const sample = { isPreview: true, emailType: 'manual', manualSubject: 'Menu', manualTemplate: 'Hello {{city}}', city: 'Bristol' }
  missingWriterObjects.set('/rest/v1/colde_tasks', {
    code: 'PGRST205', message: "Could not find the table 'public.colde_tasks' in the schema cache",
  })
  assert.equal((await call(writer, 'POST', sample)).body, 'Hello Bristol')
  missingWriterObjects.set('/rest/v1/rpc/colde_rate', {
    code: 'PGRST202', message: 'Could not find the function public.colde_rate in the schema cache',
  })
  rejectModel=true
  const background = await page.request.post(app + writer, { data: { ...sample, isPreview: false } })
  assert.equal(background.status(), 503)
  await page.goto(app + '/dashboard/emails')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'Gemini reached its request or quota limit' }).waitFor()
  await page.getByRole('button', { name: 'My template' }).click()
  await page.getByLabel('Subject line', { exact: true }).fill('Requested menu')
  await page.getByLabel('Email body', { exact: true }).fill('Here is your requested menu.')
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await page.getByText('Here is your requested menu.', { exact: true }).last().waitFor()
  for (let i = 2; i < 10; i++) assert.equal((await call(writer, 'POST', sample)).body, 'Hello Bristol')
  const limited = await page.request.post(app + writer, { data: sample })
  assert.equal(limited.status(), 429)
  missingWriterObjects.clear()
  console.log('PASS · legacy preview UI, provider error, per-user limit and durable draft isolation')
  const wrong = await page.request.fetch(app + '/api/account', {
    method: 'DELETE',
    data: { confirmation: 'DELETE', password: 'incorrect' },
  })
  assert.equal(wrong.status(), 403)
  assert.equal((await call('/api/account', 'DELETE', { confirmation: 'DELETE', password })).googleRemovalRequired,false)
  assert.equal(
    (await db.query('select count(*)::int n from profiles')).rows[0].n,
    0,
  )
  console.log(
    'PASS · account erasure with reauthentication and cascading workspace cleanup',
  )
  console.log(
    'PASS · signup, login, PostgREST grants, contact UI, review, import duplicate, preview approval, duplicate queueing, dry run, suppression, deletion, admin denial, provider configuration, business CSV and beta metering',
  )
} catch (error) {
  console.error('Acceptance failure', error?.message || 'fixture failed to start')
  throw error
} finally {
  await browser?.close()
  for (const p of children.reverse()) {
    if (p.exitCode === null) {
      if (process.platform === 'win32') {
        try {
          execFileSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], {
            windowsHide: true,
            stdio: 'ignore',
          })
        } catch {}
      } else p.kill()
    }
  }
  server?.close()
  await db?.end()
  if (clusterStarted) await cluster.stop()
}

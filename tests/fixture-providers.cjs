// Loaded only by the child Next process in staging-e2e.mjs. All fixture traffic stays on loopback.
const dns = require('node:dns/promises')
const https = require('node:https')
const http = require('node:http')
const origin = 'http://127.0.0.1:3492'
if (
  process.env.NEXT_PUBLIC_SUPABASE_URL !== origin ||
  process.env.GEMINI_API_KEY !== 'fixture'
)
  throw Error('Fixture environment required')
const resolve4 = dns.Resolver.prototype.resolve4
dns.Resolver.prototype.resolve4 = function (name, ...args) {
  if (name === 'portfolio.example.test')
    return Promise.resolve(['93.184.216.34'])
  return resolve4.call(this, name, ...args)
}
const get = https.get
https.get = function (url, options, callback) {
  return url.hostname === 'portfolio.example.test'
    ? http.get(origin + '/fixture/page', { signal: options.signal }, callback)
    : get.call(this, url, options, callback)
}
const originalFetch = globalThis.fetch
globalThis.fetch = (input, options) => {
  const url = new URL(
    typeof input === 'string' || input instanceof URL ? input : input.url,
  )
  if(url.hostname==='api.sendgrid.com')return originalFetch(origin+'/fixture/validation',options)
  if (url.hostname === 'oauth2.googleapis.com') {
    if (url.pathname === '/revoke' && options?.method === 'POST' && options.body.get('token') === 'fixture-refresh')
      return Promise.resolve(new Response(null, { status: 200 }))
    throw Error('Unexpected OAuth request')
  }
  if (url.hostname === 'gmail.googleapis.com' && url.pathname.includes('/threads/')) {
    if (url.pathname !== '/gmail/v1/users/me/threads/fixture-thread' ||
        url.searchParams.get('format') !== 'metadata' ||
        url.searchParams.getAll('metadataHeaders').join() !== 'From' ||
        url.searchParams.get('fields') !== 'id,messages(id,internalDate,labelIds,payload/headers)')
      throw Error('Unexpected mailbox access')
    return originalFetch(origin + '/fixture/metadata', options)
  }
  if (
    url.hostname === 'generativelanguage.googleapis.com' ||
    url.hostname === 'gmail.googleapis.com'
  ) {
    return originalFetch(
      origin +
        (url.hostname.startsWith('gmail.')
          ? '/fixture/mail'
          : '/fixture/gemini'),
      options,
    )
  }
  return originalFetch(input, options)
}
require('node:module').syncBuiltinESMExports()

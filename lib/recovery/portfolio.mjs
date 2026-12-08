import https from 'node:https'
import dns from 'node:dns/promises'
import ipaddr from 'ipaddr.js'

import { RequestError } from './result.mjs'

export function normalizePortfolio(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048)
    throw new RequestError('Enter a public HTTPS portfolio URL.')
  let url
  try {
    const raw = value.trim()
    url = new URL(/^[\w+.-]+:/.test(raw) ? raw : 'https://' + raw)
  } catch {
    throw new RequestError('Enter a valid HTTPS portfolio URL.')
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    (url.port && url.port !== '443') ||
    !url.hostname.includes('.') ||
    /(?:^|\.)(?:localhost|local|internal)$/.test(url.hostname) ||
    (ipaddr.isValid(url.hostname) &&
      ipaddr.parse(url.hostname).range() !== 'unicast')
  )
    throw new RequestError(
      'Use a public HTTPS site without credentials or a custom port.',
    )
  url.hash = ''
  return url.href
}

export async function readPortfolio(value) {
  const url = new URL(normalizePortfolio(value))
  const signal = AbortSignal.timeout(6500)
  const resolver = new dns.Resolver({ timeout: 1800, tries: 2 })
  const addresses = await resolver.resolve4(url.hostname)
  if (
    !addresses.length ||
    addresses.some((ip) => ipaddr.parse(ip).range() !== 'unicast')
  )
    throw Error('Only public addresses are supported.')
  const address = addresses[0]
  return await new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        signal,
        agent: false,
        family: 4,
        lookup: (_host, options, callback) =>
          options.all
            ? callback(null, [{ address, family: 4 }])
            : callback(null, address, 4),
        headers: { Accept: 'text/html' },
      },
      (res) => {
        if (
          res.statusCode !== 200 ||
          !String(res.headers['content-type'])
            .toLowerCase()
            .includes('text/html')
        ) {
          res.destroy()
          reject(Error('A direct HTML page is required.'))
          return
        }
        const chunks = []
        let size = 0
        res.on('error', reject)
        res.on('data', (chunk) => {
          size += chunk.length
          if (size > 160000) {
            res.destroy(Error('Page exceeds scan limit.'))
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () =>
          resolve(
            Buffer.concat(chunks)
              .toString()
              .replace(
                /<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi,
                ' ',
              )
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 10000),
          ),
        )
      },
    )
    req.on('error', reject)
  })
}

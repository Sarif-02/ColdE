const social = [
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'tiktok.com',
  'x.com',
  'twitter.com',
  'youtube.com',
  'threads.net',
  'threads.com',
  'pinterest.com',
  'fb.com',
  'fb.me',
]
const directory = [
  'zomato.com',
  'swiggy.com',
  'justdial.com',
  'yelp.com',
  'tripadvisor.com',
  'booking.com',
  'linktr.ee',
  'google.com',
  'maps.app.goo.gl',
  'yelp.co.uk',
  'tripadvisor.co.uk',
  'tripadvisor.ca',
  'tripadvisor.com.au',
  'opentable.com',
  'opentable.co.uk',
  'doordash.com',
  'ubereats.com',
  'deliveroo.co.uk',
  'just-eat.co.uk',
  'thefork.com',
  'fresha.com',
  'booksy.com',
  'yellowpages.com',
  'yell.com',
]
const builders = [
  'carrd.co',
  'webflow.io',
  'squarespace.com',
  'wixsite.com',
  'wordpress.com',
  'square.site',
  'weebly.com',
  'myshopify.com',
]
const shorteners = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'buff.ly',
  'lnkd.in',
]
export const websiteFilters = {
  opportunity: 'Potential businesses without independent websites',
  social_media_only: 'Social media only',
  third_party_listing_only: 'Third-party listing only',
  no_website_found: 'No independent website found after review',
  website_unavailable: 'Website unavailable',
  unconfirmed: 'Unconfirmed website status',
  independent_website: 'Existing independent website',
  all: 'All businesses',
}

export function matchesStatus(status, filter) {
  return (
    filter === 'all' ||
    (filter === 'opportunity' ? status !== 'independent_website' : status === filter)
  )
}

export function classifyWebsite(values, review) {
  const evidence = []
  for (const value of values.filter(Boolean)) {
    try {
      const url = new URL(value)
      url.hostname = url.hostname.replace(/[.]$/, '')
      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        !url.hostname.includes('.') ||
        url.hostname.endsWith('.local') ||
        /^[0-9.]+$/.test(url.hostname)
      )
        continue
      const matches = (names) =>
        names.some((n) => url.hostname === n || url.hostname.endsWith('.' + n))
      const googleSite =
        url.hostname === 'sites.google.com' && /^\/(view|site)\/[^/]+/.test(url.pathname)
      const builderRoot = builders.includes(url.hostname.replace(/^www\./, ''))
      let channel = 'website'
      let type = 'website'
      if (googleSite || (matches(builders) && !builderRoot)) {
        channel = 'hosted website'
      } else if (matches(shorteners) || builderRoot) {
        channel = 'ambiguous'
        type = 'unknown'
      } else if (matches(social)) {
        channel = type = 'social'
      } else if (matches(directory)) {
        type = 'listing'
        if (
          matches([
            'booking.com',
            'opentable.com',
            'opentable.co.uk',
            'thefork.com',
            'fresha.com',
            'booksy.com',
          ])
        )
          channel = 'booking'
        else if (
          matches(['zomato.com','swiggy.com','doordash.com', 'ubereats.com', 'deliveroo.co.uk', 'just-eat.co.uk'])
        )
          channel = 'marketplace'
        else channel = 'directory'
      }
      evidence.push({ url: url.href, channel, type })
    } catch {
      /* Malformed provider URL supplies no evidence. */
    }
  }
  if (
    review?.source &&
    [
      'website_unavailable',
      'no_website_found',
      'independent_website',
      'unconfirmed',
    ].includes(review.status)
  ) {
    return {
      status: review.status,
      evidence: [
        ...evidence,
        { source: review.source, ...(review.website && { url: review.website }) },
      ],
      confidence: 'reviewed',
      assessed_at: review.assessed_at,
      review_status: 'reviewed',
    }
  }
  const status = evidence.some((e) => e.type === 'website')
    ? 'independent_website'
    : evidence.some((e) => e.type === 'unknown') ||
        (evidence.some((e) => e.type === 'listing') &&
          evidence.some((e) => e.type === 'social'))
      ? 'unconfirmed'
      : evidence.some((e) => e.type === 'listing')
        ? 'third_party_listing_only'
        : evidence.length
          ? 'social_media_only'
          : 'unconfirmed'
  return {
    status,
    review_status: 'needs_review',
    evidence,
    confidence: evidence.length ? 'provider_reported' : 'unknown',
  }
}

import { createClient } from '@/lib/supabase/server'

// Try to find email from business website or name
async function findEmailForBusiness(businessName, address) {
  const emailsFound = []

  try {
    // Search Google for the business email
    const searchQuery = `"${businessName}" email contact`

    // Use SerpAPI if key exists
    if (process.env.SERPAPI_KEY) {
      const serpResponse = await fetch(
        `https://serpapi.com/search.json?q=${encodeURIComponent(searchQuery)}&api_key=${process.env.SERPAPI_KEY}&num=5`
      )
      const serpData = await serpResponse.json()

      // Extract emails from search snippets
      const allText = JSON.stringify(serpData)
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
      const found = allText.match(emailRegex) || []

      // Filter out generic/spam emails
      const filtered = found.filter((email) => {
        const lower = email.toLowerCase()
        return (
          !lower.includes('example.com') &&
          !lower.includes('test.com') &&
          !lower.includes('serpapi') &&
          !lower.includes('google.com') &&
          !lower.includes('schema.org') &&
          !lower.includes('w3.org') &&
          lower.length < 60
        )
      })

      emailsFound.push(...filtered)
    }
  } catch (err) {
    console.error('Email finder error:', err)
  }

  // Return unique emails only
  return [...new Set(emailsFound)].slice(0, 3)
}

export async function POST(request) {
  try {
    // Check for cron authorization or user session
    const authHeader = request.headers.get('authorization')
    const isCron = process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`

    if (!isCron) {
      // Verify user is logged in
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return Response.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }
    }

    const { businesses } = await request.json()

    if (!businesses || businesses.length === 0) {
      return Response.json(
        { error: 'No businesses provided' },
        { status: 400 }
      )
    }

    const results = []

    for (const business of businesses) {
      const emails = await findEmailForBusiness(
        business.name,
        business.address
      )

      results.push({
        ...business,
        emails,
        emailFound: emails.length > 0,
      })

      // Delay between searches
      await new Promise((r) => setTimeout(r, 500))
    }

    return Response.json({
      success: true,
      results,
      withEmails: results.filter((r) => r.emailFound).length,
      withoutEmails: results.filter((r) => !r.emailFound).length,
    })

  } catch (error) {
    console.error('Email finder route error:', error)
    return Response.json(
      { error: 'Failed to find emails' },
      { status: 500 }
    )
  }
}
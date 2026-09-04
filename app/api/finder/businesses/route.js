import { createClient } from '@/lib/supabase/server'

export async function POST(request) {
  try {
    // Verify user is logged in
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { niche, country, city, limit = 20 } =
      await request.json()

    if (!niche || !country) {
      return Response.json(
        { error: 'Niche and country are required' },
        { status: 400 }
      )
    }

    // Build search query
    const searchQuery = city
      ? `${niche} in ${city} ${country}`
      : `${niche} in ${country}`

    // Call Google Places Text Search API
    const placesResponse = await fetch(
      `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(searchQuery)}&key=${process.env.GOOGLE_PLACES_API_KEY}`
    )

    const placesData = await placesResponse.json()

    if (placesData.status !== 'OK' && placesData.status !== 'ZERO_RESULTS') {
      console.error('Places API error:', placesData.status)
      return Response.json(
        { error: `Places API error: ${placesData.status}` },
        { status: 500 }
      )
    }

    const places = placesData.results || []

    // Filter businesses that have NO website
    // and get their details
    const businessesWithoutWebsite = []

    for (const place of places) {
      if (businessesWithoutWebsite.length >= limit) break

      try {
        // Get full details for each place
        const detailsResponse = await fetch(
          `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=name,formatted_address,website,formatted_phone_number,rating,types&key=${process.env.GOOGLE_PLACES_API_KEY}`
        )

        const detailsData = await detailsResponse.json()
        const details = detailsData.result

        // Only include if NO website found
        if (!details.website) {
          businessesWithoutWebsite.push({
            name: details.name || place.name,
            address: details.formatted_address
              || place.formatted_address,
            phone: details.formatted_phone_number || null,
            rating: details.rating || place.rating || null,
            placeId: place.place_id,
            niche,
            country,
            city: city || '',
            hasWebsite: false,
          })
        }
      } catch (err) {
        console.error('Place details error:', err)
        continue
      }

      // Small delay to respect API rate limits
      await new Promise((r) => setTimeout(r, 200))
    }

    return Response.json({
      success: true,
      businesses: businessesWithoutWebsite,
      total: businessesWithoutWebsite.length,
      searched: places.length,
    })

  } catch (error) {
    console.error('Business finder error:', error)
    return Response.json(
      { error: 'Failed to find businesses' },
      { status: 500 }
    )
  }
}
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request) {
  try {
    const { linkId, url, description, highlight } = await request.json()

    // Verify user is logged in
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Step 1 — Try to fetch the webpage content
    let pageContent = ''
    try {
      const pageResponse = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ColdE Bot)',
        },
        signal: AbortSignal.timeout(8000),
      })
      const html = await pageResponse.text()

      // Extract text from HTML — remove all tags
      pageContent = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 3000) // First 3000 chars is enough
    } catch (err) {
      // If cant fetch page use description instead
      pageContent = description || 'Could not fetch page content'
    }

    // Step 2 — Ask Gemini to summarize it
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are analyzing a freelancer's portfolio or product page.

URL: ${url}
Page Content: ${pageContent}
Additional Info from Owner: ${description || 'None'}
Project to Highlight: ${highlight || 'None'}

Write a concise 2-3 sentence summary describing:
1. What services or products this person offers
2. What industries or niches they specialize in
3. Any standout projects or results mentioned

This summary will be used by AI to write personalized cold emails.
Be specific and factual. Write in third person.
Example: "Sarif is a web designer specializing in websites for small businesses. He built Dentora dental clinic and Habib Libas fashion store. He offers professional websites starting from $299 with fast delivery."`,
            }],
          }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 200,
          },
        }),
      }
    )

    const geminiData = await geminiResponse.json()
    const summary =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
      description ||
      'Portfolio link added successfully'

    // Step 3 — Save summary to database
    const adminSupabase = createAdminClient()
    await adminSupabase
      .from('portfolio_links')
      .update({
        ai_summary: summary.trim(),
        last_scanned: new Date().toISOString(),
      })
      .eq('id', linkId)
      .eq('user_id', user.id)

    return Response.json({ success: true, summary })

  } catch (error) {
    console.error('Portfolio scan error:', error)
    return Response.json(
      { error: 'Failed to scan link' },
      { status: 500 }
    )
  }
}
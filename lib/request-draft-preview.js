export async function requestDraftPreview(input) {
  let response
  try {
    response = await fetch('/api/writer/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, isPreview: true }),
    })
  } catch {
    throw new Error('Could not reach ColdE. Check your connection and try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data?.error || !data)
    throw new Error(data?.error || `Preview unavailable (HTTP ${response.status}). Try again.`)
  return data
}

export const metadataScope = 'https://www.googleapis.com/auth/gmail.metadata'

export function replySyncEnabled(env = process.env) {
  return env.GMAIL_REPLY_SYNC === 'true' && env.GMAIL_METADATA_APPROVED === 'true'
}

export function metadataUrl(job) {
  for (const id of [job.thread_id, job.message_id]) {
    if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,200}$/.test(id))
      throw Error('Missing Gmail receipt')
  }
  const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/threads/' + job.thread_id)
  url.searchParams.set('format', 'metadata')
  url.searchParams.set('metadataHeaders', 'From')
  url.searchParams.set('fields', 'id,messages(id,internalDate,labelIds,payload/headers)')
  return url.href
}

export function senderOptedIn(sender) {
  return Boolean(
    sender?.provider === 'gmail' &&
    sender.secrets.replySync === true &&
    sender.secrets.scope?.split(' ').includes(metadataScope),
  )
}

// Receipts from a previous connection may belong to a different Google account.
// A token refresh leaves updated_at intact. Reconnecting sets it to now.
export function canCheckReplies(sender, sentAt) {
  return senderOptedIn(sender) && Date.parse(sender.updated_at) <= Date.parse(sentAt)
}

export function hasReply(thread, job) {
  if (!thread.id || thread.id !== job.thread_id || !job.message_id) return false
  const sent = thread.messages?.find((m) => m.id === job.message_id)
  if (!sent?.labelIds?.includes('SENT')) return false
  return thread.messages.some((m) => {
    const headers = m.payload?.headers?.filter((h) => h.name.toLowerCase() === 'from')
    if (headers?.length !== 1) return false
    const from = headers[0].value.trim().toLowerCase()
    const email = from.match(/^[^<>@]*<([^<>]+)>$/)?.[1] || from
    return (
      !m.labelIds?.includes('SENT') &&
      !m.labelIds?.includes('DRAFT') &&
      m.id && m.id !== sent.id &&
      Number(m.internalDate) > Number(sent.internalDate) &&
      email === job.email
    )
  })
}

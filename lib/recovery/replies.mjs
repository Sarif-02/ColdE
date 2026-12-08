export function hasReply(thread, job) {
  const sent = thread.messages?.find((m) => m.id === job.message_id)
  if (!sent) return false
  return thread.messages.some((m) => {
    const from =
      m.payload?.headers?.find((h) => h.name.toLowerCase() === 'from')?.value ||
      ''
    const email = (from.match(/<([^<>]+)>/)?.[1] || from).trim().toLowerCase()
    return (
      !m.labelIds?.includes('SENT') &&
      m.id !== sent.id &&
      Number(m.internalDate) >= Number(sent.internalDate) &&
      email === job.email
    )
  })
}

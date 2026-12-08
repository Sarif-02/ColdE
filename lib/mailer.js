// Server-only delivery primitives. All sending routes enter via the approval queue.
export { prepareDelivery, loadSender, saveSender, accessToken, smtpTransport } from './recovery/sender'

import Link from 'next/link'

export const metadata = {
  title: 'Privacy policy | ColdE',
  description: 'How ColdE handles account, business, portfolio and Google API data, including access, retention and deletion.',
}

export default function PrivacyPage() {
  return <>
    <h1>Privacy policy</h1>
    <p>ColdE helps professionals research businesses, review website evidence and prepare drafts.
      The invitation beta has no sending allowance. Some features below apply only to separately authorized accounts.</p>
    <h2>Account and workspace data</h2>
    <p>We use your sign-in address, profile details, access status and usage records to authenticate you, provide the
      workspace, enforce quotas and investigate errors or abuse. The browser uses session cookies and stores your theme preference locally.
      Our hosting and authentication services can record technical information such as IP addresses, timestamps and request paths.</p>
    <p>Vercel runs the application. Supabase provides authentication and database storage. These services and the
      providers below may process data outside your country. Administrative access is reserved for authorized support,
      security and operational needs. Avoid placing sensitive information in your workspace.</p>
    <h2>Business and contact information</h2>
    <p>Searches use selected public business records from Overture Maps and, where configured, OpenStreetMap services.
      ColdE stores saved business details, website evidence, selected general mailboxes, sources and review decisions.
      Users may also supply contacts directly or through CSV and must have authority to use them. Discovery and validation
      never establish recipient permission.</p>
    <p>When configured and separately authorized, ColdE sends the selected address to the named verification provider
      (SendGrid or ZeroBounce). We store the verdict, provider and check time. An expired check requires a new validation.
      Correcting a contact clears its result. A provider may keep its own processing records.</p>
    <h2>Portfolio analysis and drafts</h2>
    <p>When you request a scan, ColdE visits the submitted public URL and can send extracted text and your notes to Google Gemini.
      AI drafting can send your supplied sender and business details, portfolio summary and instructions to Gemini.
      We save summaries and draft results for review. Manual templates do not require Gemini.</p>
    <p>Use only information cleared for this processing. Keep personal, confidential and sensitive data out of AI inputs.
      Depending on the service tier, Google may review inputs and use them to improve its products.
      See the <a href="https://ai.google.dev/gemini-api/terms">Gemini API terms</a>.</p>
    <h2 id="google">Google API data and Limited Use</h2>
    <p>Signing in with Google, where available, shares identity information for authentication. Connecting Gmail is
      a separate choice in Settings. ColdE requests your verified email address and permission to send on your behalf.
      Google processes the recipient, subject and message when sending. We store the sender address, encrypted OAuth
      credentials for offline use, permission scopes, message and thread IDs, message log and delivery status.
      Sending permission alone cannot read your inbox.</p>
    <p>Optional reply detection requires separate authorization and an explicit choice. The metadata permission
      covers mailbox headers and labels. ColdE requests only sender headers, IDs, timestamps and labels for
      recorded campaign threads from the current connection. It compares the original sent message and recipient,
      records check times and reply status, and stops pending follow-ups. We do not request reply bodies or attachments
      or retain raw reply headers. You can always record a reply manually.</p>
    <p>ColdE’s use and transfer of information received from Google APIs will adhere to the{' '}
      <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>,
      including the Limited Use requirements. We use Google data only for the features you authorize.
      We do not sell it, use it for advertising, feed mailbox data to Gemini or use it to train general models.
      We share it with service providers as necessary for the authorized features, for security or when legally required.
      Human review of Google data requires your specific consent unless permitted for security, legal obligations
      or aggregated, anonymized internal operations.</p>
    <h2 id="retention">Retention and deletion</h2>
    <ul>
      <li><Link href="/dashboard/settings?tab=email">Settings → Sender Email → Remove</Link> deletes stored sender
        credentials and requests Google revocation for Gmail. You can also remove ColdE in{' '}
        <a href="https://myaccount.google.com/connections">Google connections</a>. Disconnecting leaves message history
        and approvals in the workspace. Review queued work before reconnecting.</li>
      <li>Deleting a contact removes its workspace record and associated message logs. We retain its address in
        that workspace’s suppression list to prevent recontact. Independent source records may still appear in search.</li>
      <li>Workspace data generally remains until removed or your account is deleted. Background processing clears
        completed or expired task records older than a day when cleanup runs. Message history can persist until
        operator cleanup or deletion. Expired access alone does not erase your workspace.</li>
      <li><Link href="/dashboard/settings?tab=password">Settings → Password → Delete account</Link> requires a current
        password or a recent Google sign-in and confirmation. Resolve uncertain deliveries first.
        Deletion removes your active account and linked workspace. It cannot recall mail or remove copies held
        by recipients. Security, audit and usage records, service logs and protected backups may remain until
        separately cleared or rotated.</li>
    </ul>
    <p><Link href="/support">Contact support</Link> to request access, correction, deletion or restriction, report
      an unwanted listing or raise a privacy concern.</p>
  </>
}

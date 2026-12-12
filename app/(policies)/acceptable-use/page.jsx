import Link from 'next/link'

export const metadata = {
  title: 'Acceptable use | ColdE',
  description: 'Rules for business research, contact processing and authorized email in ColdE.',
}

export default function AcceptableUsePage() {
  return <>
    <h1>Acceptable use</h1>
    <h2>Research responsibly</h2>
    <p>Use only authorized sources, public portfolio pages you have permission to analyze and business records
      you have a right to process. Check identity, attribution and freshness before relying on them.</p>
    <p>Do not scrape restricted services, harvest personal addresses, guess private emails, sell contact lists,
      re-identify people or redistribute data without rights. Never submit secrets, confidential material or
      personal information for AI analysis. Do not copy mailbox content into AI prompts.</p>
    <h2>Obtain permission before communicating</h2>
    <p>Unsolicited commercial messages, bulk prospecting, harassment, phishing and impersonation are prohibited.
      A public mailbox, a validation result or an existing relationship alone cannot authorize a message.</p>
    <ul>
      <li>Use an authorized sender, keep evidence of the recipient’s request or permission and limit the content
        to requested information or agreed client service.</li>
      <li>Follow the rules for both parties’ locations and the mail provider. Use accurate subjects, identity and
        contact details. Review and approve each message. Include a working opt-out.</li>
      <li>Honor withdrawals immediately, record replies and bounces, and stop any follow-up after a reply or objection.</li>
    </ul>
    <h2>Protect accounts and services</h2>
    <p>Never bypass restrictions, approval, quotas or suppression using other accounts, imports or providers.
      Do not attempt to access another workspace or interfere with the service. We may suspend access for misuse.</p>
    <p><Link href="/support">Report abuse or request removal</Link> even if you do not have an account.</p>
  </>
}

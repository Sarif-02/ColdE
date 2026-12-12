import Link from 'next/link'

export const metadata = {
  title: 'Terms of service | ColdE',
  description: 'Access, responsibilities and limitations of the ColdE invitation beta.',
}

export default function TermsPage() {
  return <>
    <h1>Terms of service</h1>
    <p>By using ColdE, you agree to these terms and the <Link href="/acceptable-use">acceptable use policy</Link>.
      Review the <Link href="/privacy">privacy policy</Link> before adding data or connecting a service.</p>
    <h2>Beta access</h2>
    <p>ColdE is for adults aged 18 or older working in a professional or business capacity. You need authority
      to act for any organization you represent. Keep invitations and credentials private and report unauthorized access.</p>
    <p>The discovery beta is free, limited by invitation, quotas and expiration. Paid subscriptions are inactive.
      A grant does not renew into a paid plan. Features, limits and access may change during testing.
      Availability depends on the region, provider and approvals. Sending is outside this beta.</p>
    <h2>Your work and sources</h2>
    <p>You retain your rights to your content and authorize the processing necessary to provide the features
      you request. Supply only data you may lawfully process and share. Respect source licenses, notices and
      provider terms. Access to a record grants no ownership or permission to contact anyone.</p>
    <p>Check business identity, website evidence, contact authority, draft accuracy and any required permissions
      yourself. Coverage may be incomplete or out of date. AI output can be wrong. We cannot guarantee delivery,
      replies, new clients or uninterrupted availability. Keep independent copies of important work.</p>
    <h2>Ending access</h2>
    <p>We may suspend access to address misuse, security concerns or provider requirements. You may stop using ColdE
      and <Link href="/privacy#retention">delete your account</Link>. Mandatory protections under applicable law remain in effect.</p>
    <p>We will publish changes on this page. <Link href="/support">Contact support</Link> for help or to dispute an access decision.</p>
  </>
}

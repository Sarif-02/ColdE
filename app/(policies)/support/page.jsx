import Link from 'next/link'

export const metadata = {
  title: 'Support and bug reports | ColdE',
  description: 'Contact ColdE for help, data requests, abuse reports or bug reports.',
}

export default async function SupportPage({ searchParams }) {
  const configured = process.env.COLDE_SUPPORT_EMAIL?.trim()
  const email = /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(configured || '') ? configured : 'colde.support@gmail.com'
  const removeGoogle = (await searchParams).remove === 'google'
  return <>
    <h1>Support</h1>
    {removeGoogle && <p role="alert" className="alert alert-warning">
      Google access may still be active. Open <a href="https://myaccount.google.com/connections">Google connections</a>,
      select ColdE and remove its access.
    </p>}
    <p>Email <a href={'mailto:' + email}>{email}</a> for an invitation, account help, a privacy request or a report of abuse.</p>
    <h2>Report a bug</h2>
    <p>Include the page name, approximate time and time zone, browser, what you did and what happened.
      Include a request reference if one appeared. Remove names, addresses and private information from screenshots.</p>
    <p><a href={'mailto:' + email + '?subject=ColdE%20bug%20report'}>Draft a bug report</a></p>
    <h2>Report a security or privacy concern</h2>
    <p>Send the smallest description needed to investigate. Keep passwords, connection links, tokens,
      contact files, message content and payment information out of your email. For account requests, use your
      sign-in address when possible. We may need to confirm your identity.</p>
    <p><a href={'mailto:' + email + '?subject=ColdE%20privacy%20or%20security'}>Contact the operator privately</a></p>
    <h2>Stop messages or remove data</h2>
    <p>Use the stop link in a ColdE message to opt out from that sender. Report unwanted mail here with
      the sender and time. You can request a correction, access, restriction or deletion even without a ColdE account.</p>
    <p><Link href="/privacy#retention">Manage a sender connection or delete your account</Link></p>
  </>
}

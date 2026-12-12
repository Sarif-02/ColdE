# ColdE · Google verification packet

Prepared 12 December 2026 for Sharif Khan, India. This is application material. It does not establish the OAuth project status, approval, receipt of a test message or an assessment result.

## Console observations

The owner-authorized [ColdE project](https://console.cloud.google.com/auth/audience?project=colde-507813) showed External, Testing, one test user, and a disabled Publish app button pending branding configuration. The Gmail API was enabled. The web client included the production Gmail callback, the local Gmail callback and the production Supabase Auth callback. Data Access listed gmail.metadata under restricted scopes and no sensitive scopes. The website, privacy and terms fields were blank. Verification Center showed the Testing exemption only. No production verification or restricted access approval was observed. No Google settings were changed.

## Public details

| Field | Proposed entry |
| --- | --- |
| App and operator | ColdE, operated by Sharif Khan in India |
| Support | colde.support@gmail.com • [support and data requests](https://colde-indol.vercel.app/support) |
| Website | [ColdE](https://colde-indol.vercel.app/) |
| Policies | [Privacy and Google data use](https://colde-indol.vercel.app/privacy#google) • [Terms](https://colde-indol.vercel.app/terms) • [Acceptable use](https://colde-indol.vercel.app/acceptable-use) |
| Web client redirect URI | `https://colde-indol.vercel.app/api/gmail/callback` |
| Purpose | Professionals review business information and draft answers to requests or agreed client service messages. Separately enabled senders can authorize delivery of individually reviewed messages. Discovery is independent of recipient permission. The free discovery beta cannot connect a sender or send. |

## First submission · send only

1. In [Google Cloud](https://console.cloud.google.com/), select the project owning the web application client matching the server’s `GOOGLE_CLIENT_ID`. In [APIs & Services → Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com) verify that the API is enabled. Under [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients), open that client and compare **Authorized redirect URIs** exactly to the URI above. Keep `GOOGLE_CLIENT_SECRET` server-only. Google sign-in through Supabase, when configured, has its own provider callback from Supabase Authentication → Providers → Google. Do not replace that URI with the Gmail callback.
2. In [Audience](https://console.cloud.google.com/auth/audience), record the user type, publishing status and applicable test users. External apps in Testing which request Gmail permission get [seven-day refresh tokens](https://developers.google.com/identity/protocols/oauth2#expiration). Production publication does not guarantee access approval or permanent tokens. A Workspace administrator can restrict access.
3. Verify control of the relevant top private domains through [Search Console](https://search.google.com/search-console) using an account associated with the project. Check all linked app pages, callback hosts and clients. If a host cannot be verified, establish a domain under the operator’s control and update the URLs, redirects and deployment together. Do not claim ownership of the hosting provider’s parent domain. Follow [Google’s domain and branding requirements](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification).
4. In [Branding](https://console.cloud.google.com/auth/branding), enter the public details, exact unfragmented privacy URL `https://colde-indol.vercel.app/privacy`, authorized domains and a monitored developer contact. Confirm the support address is selectable. Check the links signed out on mobile and desktop. The page must explain the authorized sending feature while making the beta limits clear. Use **Verify branding** and **Publish branding** when eligible and approved for release.
5. In [Data Access](https://console.cloud.google.com/auth/scopes) → **Add or remove scopes**, declare the scopes the actual clients use. For the ColdE sender, use the two rows below. Keep metadata out of this request. Under [Verification Center](https://console.cloud.google.com/auth/verification), complete the brand and [sensitive-scope review](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification), add the video and justifications, and respond to Google’s follow-up. Publish the external audience only at the approved release step. Confirm the approved scopes and client before testing a permitted external account. The app still enforces its own entitlement and delivery gates.

| Requested scope | Justification for the reviewer |
| --- | --- |
| `https://www.googleapis.com/auth/userinfo.email` | The user chooses a mailbox separately from account sign-in. We check the Google-verified address and show it in sender settings so the user knows which account will send. |
| `https://www.googleapis.com/auth/gmail.send` | A user with communication access approves each recipient, purpose and message before sending. The server calls Gmail messages.send for eligible jobs, including scheduled jobs while the user is away. It saves the receipt IDs to show the result and protect against repeat delivery. This scope needs no inbox read, draft-management or mailbox modification access. |

## Optional second submission · reply checks

The [Workspace developer policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy) identifies productivity and consent-based CRM workflows as potentially eligible. It prohibits unsolicited commercial mail. Eligibility depends on the actual use and controls, including lead sourcing and marketing claims. Google decides. The [Gmail scope classification](https://developers.google.com/workspace/gmail/api/auth/scopes) is sensitive for send and restricted for metadata. Because a server processes the latter, plan for [restricted-scope verification and annual independent CASA security assessment](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) unless Google confirms an exception. Assessor pricing varies. Obtain approval before incurring any cost.

**Proposed justification for `https://www.googleapis.com/auth/gmail.metadata`**. An opted-in sender wants pending follow-ups to stop when a recipient replies. Send permission returns an outgoing receipt but cannot detect an incoming reply. For the current sender connection we fetch metadata on known campaign threads, match the original sent ID and a later recipient From address, then update the log, reply count and follow-up state. We cannot use a user-selected message add-on to perform the check while the sender is offline. We request no body, attachment, mailbox listing or modify permission. Manual recording remains available.

- Review the [Limited Use obligations](https://developers.google.com/terms/api-services-user-data-policy), operator access, incident response, backup deletion schedule, vendor agreements and retention settings before submission. The admin UI limits routine email monitoring to status and time. Legacy database admin read grants still cover additional fields. Review and narrow those grants under a separately approved migration or document equivalent controls before restricted data processing. Do not give ordinary beta users administrator roles.
- Until requirements and explicit release approval are met, leave **both** `GMAIL_METADATA_APPROVED` and `GMAIL_REPLY_SYNC` unset or false. After approval, set both to `true` in the production Vercel project and redeploy. These are operator attestations, never evidence of Google approval. Settings → Sender Email → Remove, then explicitly select **Check Gmail replies for new campaign messages**, reconnect and grant the additional scope. Earlier receipts remain manual to avoid checking another mailbox after a sender switch.
- The application uses [threads.get](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.threads/get) with metadata format, From header and a [partial response](https://developers.google.com/workspace/gmail/api/guides/performance) for thread ID, message ID, time, labels and headers. The server discards raw headers and stores status and check times. A From match is a conservative stop signal, never an authenticated instruction or consent.

## Video and acceptance script

Use an isolated communication-authorized workspace, empty queue and controlled addresses with documented authorization. Obtain separate approval before sending. Demonstrate only the requested scopes. Follow the current Verification Center instructions for a private review via an unlisted YouTube video. Do not publish tokens, secrets, third-party details or private browser logs.

1. Show the signed-out homepage, support and privacy links, then sign in. Show the approved workspace, recipient request, contact review, country eligibility and limits.
2. Show Settings → Sender Email, the disclosure and Connect Gmail account. Record the English Google consent screen with app name, the requested permissions and callback result. Show decline handling and reconnection. Confirm the displayed sender address.
3. Show the actual message preview, user approval, scheduled claim, provider receipt, usage change, opt-out and delivery to the controlled mailbox. Check a repeat run creates no duplicate. A provider receipt alone cannot prove inbox delivery.
4. For a separately approved metadata demonstration, show explicit opt-in and consent **before** a new controlled send. Keep an authorized follow-up pending, reply from the recipient in that thread and check Email log. Verify one reply, cancellation of the pending follow-up, no duplicate on repeat and no unrelated thread requests. Show manual fallback and a disconnected or send-only account.
5. Demonstrate sender removal, [Google connection removal](https://myaccount.google.com/connections) and test-account deletion. [OAuth revocation](https://developers.google.com/identity/protocols/oauth2/web-server#tokenrevoke) may affect other grants for the same account and project. Local erasure can succeed even when Google is unavailable. Confirm the Google-side grant separately if prompted.

## Separate AI controls

The [Gemini API terms](https://ai.google.dev/gemini-api/terms) require adult professional users in [supported regions](https://ai.google.dev/gemini-api/docs/available-regions). EEA, UK and Swiss users require Paid Services. Unpaid requests must exclude personal, confidential and sensitive data. Check the project tier and data flow before enabling scans or drafts that include personal names or site content. Use `BETA_AI_DAILY=0` to stop beta AI processing when prerequisites are unmet. Do not send Gmail metadata or reply content to Gemini.

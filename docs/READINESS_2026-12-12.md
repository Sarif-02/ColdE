# ColdE readiness · 12 December 2026

**Production discovery works for ten bounded areas. General delivery remains blocked.** The main commercial limitation is contact coverage. In three controlled restaurant extracts only four of 317 potential website opportunities had a qualifying general mailbox. No contact became authorized through discovery or verification.

## What is running

| Capability | Status | Evidence and limits |
|---|---|---|
| ECC installation and project workflow | WORKING AND TESTED | Native ecc@ecc 2.2.3 from the [official marketplace](https://github.com/affaan-m/ECC#codex-app-and-cli) on Windows Codex 0.177.1. CLI lists installed and enabled. User home is C:/Users/sarif/.codex. [AGENTS.md](../AGENTS.md) retains the Next.js rule and adds the permanent workflow. Open a fresh Codex session, or restart the app for plugin discovery. |
| GitHub and Vercel | DEPLOYED AND VERIFIED | [Main commit 48cd52f](https://github.com/Sarif-02/ColdE/commit/48cd52f6b653211f177a182f776527b0429e906c), [green checks](https://github.com/Sarif-02/ColdE/actions/runs/48963948438) and [production](https://colde-indol.vercel.app) READY on that same full SHA. Later changes remain in the local working tree. |
| Production database | DEPLOYED AND VERIFIED | 20 migrations through 202612110001. Reviewed SQL matched staging. Verified 3 users, one campaign, one test job, four workspace saves and 5,634 places before the production QA save. Verified the reviewed New York import, 18 rows across 17 distinct mailboxes. Existing Bristol pilot has three. |
| Website opportunity search | DEPLOYED AND VERIFIED | Signed-in production QA exercised all four New York pages, 171 unique results and contact lookup. Saved Brooklands Cafe only in the isolated QA workspace. The role candidate was unverified. No change to the owner's campaign or workspace. |
| Production campaign-specific prefill | IMPLEMENTED BUT UNVERIFIED | Owner campaign targeting and server-side search were checked read-only. Prefill, selection, campaign association and the reviewed-contact draft handoff ran in the authenticated local harness. No production owner impersonation or new production campaign. |
| Additional markets, evidence classification and plan automation | WORKING AND TESTED | Migration 21 installed only on isolated staging, 1,993 places, four regions and zero delivery jobs. The matching app was tested locally with a real database and controlled services. London and Mumbai imports and the coverage query were verified on hosted staging. |
| Automatic regional preparation | REQUIRES CONFIGURATION | Durable requests and the operator selection logic are tested. A staging no-op was confirmed. The complete scheduled external runner has not been operated continuously. It needs an approved catalog, existing host and release review. |
| Background processing independent of delivery | IMPLEMENTED BUT UNVERIFIED | Local HTTP worker tested across all pages. The separate GitHub workflow is local and opt-in. It has never run on GitHub. |
| Manual, CSV and licensed Overture contacts | WORKING AND TESTED | Current production pilot works. Local changes add exact workspace linking, optional CSV businessId, source checks, suppression checks, eligibility and duplicate control. No outreach follows an import. |
| Broader commercial contact coverage | BLOCKED | No adequate source demonstrated. Foursquare OS access and Data Axle commercial evaluation require separate arrangements. The hosted Foursquare API is excluded from this use under standard terms. |
| Live additional commercial API integrations and bulk exports | NOT IMPLEMENTED | No approved access, export grants, or qualified paid data supplier. No purchases. |
| Optional SendGrid validation | REQUIRES CONFIGURATION | Adapter, cached verdicts, correction reset, local consent gate and provider fixtures tested. Dedicated validation access and processing approval absent. Zero live verified candidates. |
| International delivery | REQUIRES EXTERNAL APPROVAL | 11 discovery countries in the new configuration, ten eligible for individual deployment review. No recipient country enabled in production. India discovery only. Purpose and permission checks remain mandatory. |
| Gmail connection and individual test | DEPLOYED AND VERIFIED | Gmail send authorization present. Owner confirmed Inbox delivery of the single approved test accepted on 11 December at 1:58 AM IST. One usage entry. This was a mailbox test, separate from a live campaign. |
| General scheduler and live campaign test | BLOCKED | Read-only production check returned HTTP 200, one campaign, zero sends and country_policy_missing. GitHub scheduler disabled manually. No scheduler heartbeat. Last observed task heartbeat 11 December 2026 at 01:56 IST. There is no approved live campaign recipient. |
| Replies and permanent bounces | WORKING AND TESTED | Manual fallback and suppression paths present. Local Gmail metadata fixture updated the campaign, blocked a pending follow-up and returned no duplicate reply. Signed permanent bounce tests matched identifiers, rejected mismatches and suppressed once. Uncertain provider outcomes remain held. |
| Live automatic reply and bounce ingestion | REQUIRES EXTERNAL APPROVAL | Production Gmail has send scope only. GMAIL_REPLY_SYNC is absent and the live endpoint returned 409. Google metadata approval and reconnection are needed for automation. BOUNCE_RELAY_SECRET and the relay are absent. Use Email log for manual updates. |

## Original Restaurant campaign

The first blocker is location selection. The existing United States campaign has a blank city. Open [Campaigns](https://colde-indol.vercel.app/dashboard/campaigns), choose **Find campaign opportunities**, choose New York and search Restaurant with the potential website filter. Save only desired records to the selected campaign. Review website evidence and any contact's authority before drafting. This lets the owner evaluate results without altering the campaign's original settings.

The New York area has 767 businesses across the seven supported categories. Of 284 restaurants, 113 had independent website evidence and were excluded before pagination. The remaining 171 were 63 social-only and 108 unconfirmed. Zero third-party-only, unavailable or reviewed absence. Of 22 opportunities with any email field, only one passed the initial general-address and attribution filter. Zero verified mailboxes. An empty source field cannot establish website absence. The system distinguishes hosted sites and listing channels, preserves source dates and accepts a reviewed identity and evidence record. It does not automatically prove site ownership, downtime or absence. No precision or recall estimate is warranted.

The owner has one workspace bookmark, one portfolio summary and one Gmail sender. The campaign has zero linked businesses, completed assessments, attached contacts, eligible recipients, drafts, approvals, pending jobs, acceptances, failures and replies. Starter entitlement active through 7 January 2027. Sending window 09:00–08:59 Asia/Kolkata across midnight. Campaign limit 150, bounded by the account's 10 per UTC day and 200 per month. One monthly unit used. The active flag describes the campaign configuration only.

## Database coverage

These are actual active database counts. All are small city-center extracts from release 2026-11-18.0. Website statuses represent the public source before any user's review. All listed rows had zero third-party-only records. An installed area does not establish citywide or countrywide completeness.

| Environment and market | Businesses | Independent | Social only | Unconfirmed | Restaurants | Restaurant opportunities |
|---|---:|---:|---:|---:|---:|---:|
| Production · AE Dubai |306|163|131|12|118|66|
| Production · AU Sydney |984|684|286|14|267|116|
| Production · CA Toronto |453|377|69|7|114|27|
| Production · DE Berlin |265|201|30|34|75|26|
| Production · FR Paris |670|373|149|148|279|157|
| Production · GB Bristol |296|211|49|36|74|34|
| Production · NZ Auckland |413|286|125|2|157|49|
| Production · SG Singapore |1,114|561|533|20|416|257|
| Production · US New York |767|457|148|162|284|171|
| Production · ZA Cape Town |366|197|165|4|147|69|
| **Production total** |**5,634**|**3,510**|**1,685**|**439**|**1,931**|**972**|
| Additional staging · GB London |773|562|110|101|272|92|
| Additional staging · IN Mumbai |157|53|100|4|76|54|

Staging also holds Bristol and New York. The ten production regions have 2,124 potential opportunities across all categories. Staging London has 25 role records across 23 mailboxes and Mumbai has five. Of these, only three records in total are restaurant opportunities. [Contact measurements, providers, terms and costs](CONTACT_COVERAGE.md)

## Verification and recovery

- ECC was installed at user scope, outside the app, using the native marketplace workflow. Relevant configuration, testing, verification, database and security guidance was consulted. Existing MCP settings, skills and plugins were preserved. No conflicting Gravitas configuration was found. No legacy sync, extra hook trust, relaxed protections or production ECC dependency. The optional session-start hook was reviewed and left untrusted. Bundled Chrome DevTools configuration was not exercised. Specialist follow-up capacity was limited, so the remaining review and checks were performed directly.
- Encrypted recovery files in the Windows user profile under AppData/Local/ColdE/Recovery are codex-pre-ecc-20261212-155953.zip.dpapi and coldE-production-public-auth-20261212-before-opportunities.dump.dpapi. Configuration round-trip and database archive read via pg_restore were checked. The archive covers public and auth. No restore over production was attempted.
- The deployed revision passed 40 tests, build, lint and checks. The later working tree passed **45 automated tests**, native PostgreSQL concurrent claims and limits, fresh migrations, lint, production build of 47 static pages, dependency audit with zero known vulnerabilities and diff checks. Next.js warned that it ignored a lockfile above the repository. Git reported Windows line-ending normalization notices.
- Local browser acceptance used Edge, real local PostgreSQL and PostgREST, controlled Auth, Gemini, Gmail and validation services. It covered tenant restrictions, account cleanup, legacy schema handling, campaign setup, missing region request, 171 unique saved matches without extra send jobs, manual continuation, role lookup, contact CSV linking, cached verification, approval, scheduler dispatch, receipts, usage, reply replay and follow-up blocking. Layout checks covered 375 and 1280 pixels and both themes. Signed-in production QA and the previous owner-confirmed Gmail delivery were separate from these fixtures.
- Regression coverage includes safe portfolio URLs, request limits, encrypted sender handling, timezone and overnight checks, immutable release retries, rollback, RLS, stale work and suppression. These checks do not constitute a full independent security audit or provider certification.
- [Staged migration](../supabase/migrations/202612120001_discovery_plans.sql) SHA-256 at review was `af595e177d87aa46134a9be26a8a1d80be3535abbdefe8db98bcaddc6be11f24`. Deployment and import of the later work require a new release decision. Keep general delivery paused.

## Next decisions

See [service settings and operator steps](OPERATOR_CONFIGURATION.md) and [the country-by-country review](INTERNATIONAL_POLICY.md). A live campaign test requires a separate approved recipient and purpose after policy and sender checks. No new real email, paid validation or general delivery occurred during the discovery release or subsequent development.

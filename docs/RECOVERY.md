# ColdE recovery report · 3–4 December 2026

The [7 December production recovery report](PRODUCTION_RECOVERY.md) updates the database, Gmail, deployment and discovery results below.

**The December 3 scheduler never reached the app.** All three HTTP calls returned 404. The running campaign also has an overnight window the committed scheduler can never pass. The local replacement handles that window. The database configured for this checkout exposes only five legacy tables. Local recovery passed an authenticated browser acceptance run on disposable PostgreSQL. A hosted rollout and an external mailbox test remain outstanding.

## A. Exact root causes and evidence

| Symptom | Reproduced evidence | Where the failure occurs |
|---|---|---|
| Add portfolio link | The service schema for portfolio_links has id, user_id, url, label, ai_summary, last_scanned and created_at. A zero-row select of description returned HTTP 400, SQLSTATE 42703, “column portfolio_links.description does not exist”. The old add form included description even when empty and replaced every DB error with “Failed to add link.” | Browser insert payload disagreed with the legacy schema. This was established without inserting a production record. |
| Portfolio scan | The form called the scanner only after insertion. The previous scanner required the missing colde_rate RPC, selected the missing description column, silently swallowed fetch failures and required GEMINI_MODEL. The local configuration supplies a key only. | Several independent blockers precede a successful summary. The old scanner used an inline request without a persistent scan job. |
| Active campaign, zero emails | GitHub recorded a completed scheduled run on 3 December at 11:49 UTC, commit 58732ba. Its log contains “Scheduler status: 404”, “Reply detection status: 404” and “Follow-up status: 404”. The workflow targets colde.vercel.app and echoes the HTTP status without failing. The latest GitHub Production deployment record also points to 58732ba. | Failure before discovery or delivery on this run. A successful workflow badge hid three failed requests. [Run 47099628059](https://github.com/Sarif-02/ColdE/actions/runs/47099628059) |
| Campaign Health | The configured service key read campaigns successfully. The API schema listed only /profiles, /campaigns, /portfolio_links, /emails_sent and /daily_stats. colde_workspace_health returned HTTP 404 / PGRST202. The old page required every query to succeed. | Missing recovery RPCs and tables. checked() converted their PostgREST errors into one generic message. |
| Discovery & Contacts | colde_contacts and colde_tasks returned HTTP 404 / PGRST205. colde_businesses is absent from the service-visible schema. Both initial page requests were coupled with Promise.all. | The storage for bookmarks and contacts is unavailable. The previous page could lose a successful section when the other read failed. |

The November/December recovery changes were already uncommitted in this working tree. The incident fixes build on them. Local unauthenticated requests to /api/health, /api/contacts and /api/portfolio/scan returned HTTP 401 JSON. The hosted health route returned HTML 404 at both aliases tested. Supabase Auth settings and service-role REST reads succeeded. Direct production SQL, RLS catalog, migration history and Vercel function logs were unavailable. REST evidence establishes what the app can access; only SQL inspection distinguishes missing DDL from objects hidden by a stale cache or custom grants.

## B. Fixed issues and affected files

| Area | Local implementation |
|---|---|
| Portfolio save and recovery | app/api/portfolio/route.js, app/api/portfolio/scan/route.js, lib/recovery/portfolio.mjs, portfolio-analysis.mjs, tasks.js and app/dashboard/portfolio/page.jsx. Normalize public HTTPS URLs, remove fragments, scope duplicates by owner and serialize migrated submissions. The link and task are created in one transaction. An interrupted browser leaves recoverable work. On the original schema the authenticated owner can save the URL and label, with an explicit notice about unavailable notes and scans. |
| Portfolio analysis | Public IPv4 DNS results are checked and pinned to the TLS request. The scanner bounds DNS, fetch time and bytes and requires a direct HTML response. It rejects redirects, credentials, nonstandard ports and nonpublic destinations. It removes script and style content. Gemini uses the writer's default model, returns structured categories and must omit unpublished facts. A lease-fenced completion saves a readable summary for the two existing writer entry points. Status, reason, retry and the last successful summary survive failures. IPv6-only sites, scripts requiring browser rendering and redirect-only links require a direct supported page. |
| Health and errors | app/api/health/route.js, components/dashboard/CampaignHealth.jsx, lib/recovery/api.js, result.mjs. Per-section unknown states, schema/permission codes, correlation IDs, safe server logs, worker completion timestamps, saved/reviewed businesses, contacts, suppressions, jobs, usage, latest discovery/reply checks and tenant-scoped dry run. Draft previews live in the editor; the application has no pending-draft ledger. Next scheduler execution is shown as unconfirmed. |
| Discovery and contacts | lib/recovery/discovery.js, imports.js, approve.js, app/api/contacts/route.js, app/api/finder/businesses/route.js and dashboard discovery/emails pages. Identified geocoding, shared public-geocoder rate gate, bounded city cache, radius and provider bounds, upstream errors and source-ID deduplication. An authenticated legacy user can search the local Overture snapshot while recovery is pending. Server pagination, explicit owner/business relationships, source, review freshness, suppression, market eligibility and contact-to-campaign drafting are connected. |
| Delivery | lib/recovery/worker.js, sender.js, security.mjs, Gmail connect/callback, sender/connect and settings. Settings reads the encrypted sender connection. A legacy connected flag alone cannot establish mailbox readiness. Definite Gmail refusals record failure and release the reservation. A lost reply remains uncertain. A known receipt is retained when final logging fails and the database can record the reconciliation state. |
| Scheduling | .github/workflows/scheduler.yml and app/api/jobs and scheduler. Complete each independent HTTP call, require HTTP 200 and the expected JSON response, store successful worker heartbeats even when idle and keep the delivery queue in PostgreSQL. Dashboard dry-run tests only the signed-in workspace; bearer secrets stay server-side. |
| Operating tools | scripts/doctor.mjs, package.json, .env.example, docs/SETUP.md, ENVIRONMENT.md, supabase/preflight.sql and recovery tests. The paper-and-ink layout, typography and navigation were retained. |

## C. Database recovery and approval scope

**Applied only to disposable local databases.** The hosted project had two profiles, one campaign, zero portfolio rows, eight email-history rows and three daily-stat rows at inspection. Its portfolio IDs have a generated UUID default. Legacy campaign send times are text; the new evaluator accepts both these strings and PostgreSQL time values. The hosted profiles table lacks the fresh bootstrap's email column, which the current public profile reads do not require.

The exact proposed SQL is in [the migration directory](../supabase/migrations). Run filenames in ascending order. For this existing project, skip supabase/bootstrap/fresh.sql. Never replay a version already recorded as applied. These are the proposed changes for review before any production approval.

| Version suffix under 20261201 | Changes |
|---|---|
| 0001 recovery | Plans, subscriptions, contacts, suppressions, senders, approvals/jobs, usage, campaign runs, business observations, deduplication, reservation/dispatch/finish functions, ownership and plan gates. |
| 0002 sender | Service-only save/forget functions for encrypted senders. Installing the functions preserves existing sender data. A subsequent explicit reconnect replaces the legacy credential. |
| 0003 operations | Legacy RLS barriers, owner access, explicit profile grants, protected admin predicate, ticks, due-work and suppression functions. |
| 0004 privacy through 0008 retention | Contact erasure, billing events, replies, follow-ups, audit records and a callable retention function. Installing these definitions does not invoke erasure or retention. |
| 0009 legacy_usage | Backfill existing successful sends in the current UTC month into the usage ledger. Historical recipients are not queued. |
| 0010 checkout through 0015 health | Checkout state, bounce events, durable tasks and leases, task privacy, account-erasure guard, workspace health. |

Then apply [202612030001_portfolio.sql](../supabase/migrations/202612030001_portfolio.sql) and [202612030002_diagnostics.sql](../supabase/migrations/202612030002_diagnostics.sql). The first adds the missing description column if needed, highlight and scan state; extends the task-kind check; adds the owner-scoped queue function, completion trigger and expired-task handling; and restricts authenticated portfolio writes to the protected save path and owner deletion. Previously saved links and duplicates survive. The second adds a tenant-bound business reference to contacts, a service-only worker heartbeat table and service-only diagnostics and definitive-rejection functions. Both request a PostgREST schema reload. No historical recovery SQL was edited in this incident pass.

Local tests applied all 17 migrations on a fresh database and upgraded a populated legacy-shaped fixture. They checked primary keys, existing summary, sender material and email history, usage backfill, isolation and grants. The real project may contain additional policies, triggers and constraints that the Data API cannot enumerate. The preflight and staging-clone rehearsal in section H cover that gap.

## D. Environment variables and deployment differences

The [complete environment table](ENVIRONMENT.md) lists actual names, requirements, status, sources, destinations, cost implications and unused legacy keys. Local OSM URLs were already set. Supabase and Gemini were reachable. Google OAuth credentials and CRON_SECRET were present. I generated SENDER_ENCRYPTION_KEY and UNSUBSCRIBE_SECRET in the ignored local file, copied the existing attributed pilot into ignored .local-data, and set OVERTURE_SNAPSHOT to that file. No delivery country was selected on your behalf. These local values have not been copied to Vercel or GitHub.

GitHub's authenticated repository API confirmed the scheduler workflow is active, the CRON_SECRET secret exists and the COLDE_APP_URL repository variable is absent. Secret values are write-only, so cross-environment equality remains unverified. Vercel Development, Preview and Production scopes were unavailable for authenticated inspection. There was no signed-in hosting console in the available browser inventory.

## E. Business discovery and contact availability

| Source | Actual evidence | Product boundary |
|---|---|---|
| Overture Maps | Release-pinned extraction script and attributed local snapshot of 172 businesses. A new Bakery query returned five records each for Bristol, New York, Toronto, Sydney and Dubai. Across the 25 results, 19 had a provider-reported independent website, two were social-only and four were unconfirmed. The authenticated UI searched Bristol and bookmarked a real result in the disposable DB. | Small city-centre samples; no national coverage claim. No email addresses in the searchable projection. Contributor notices must accompany a shared extract. [Pilot measurements](OVERTURE_PILOT.md) |
| OpenStreetMap | Configured HTTPS geocoder and interpreter, exact variable names verified. The Bristol geocode reached Overpass. Repeated live Overpass searches returned HTTP 502. Parsing, timeout, category, attribution and failure behavior were exercised locally. | Live OSM search is unavailable at the tested endpoint. A search covers the supported tag and bounded area, up to 50 observations. Missing tags leave the website status unconfirmed. |
| Google | Maps link supports human review. No Places ingestion or contact-search adapter is active. | A Places key in the local file cannot enable a directory or a contact pipeline. |
| Manual and CSV | Authenticated contact save, review, new CSV import with provenance, duplicate handling, suppression and approval passed locally. A mismatched contact-to-business correction returned 422 and a matching correction persisted its business ID. Optional saved-business selection validates owner, name and country; the composite foreign key enforces tenant ownership. | Syntax, review, recipient permission, mailbox verification and current eligibility are separate. An individual contact type does not prove ownership. |
| Licensed enrichment and mailbox verification | Neither adapter exists. The previous Overture aggregate measured 23,357 records with an email field among 66,253 observations. | Field presence does not establish identity, deliverability or permission. Import appropriately authorized contacts to progress. No additional paid API is required for that workflow. |

## F. Scheduler and the existing campaign

| Stage | Observation |
|---|---|
| Activation and schedule | One active US restaurant campaign started 2 December 2026, no end date, all weekdays enabled. Asia/Kolkata 09:00–08:59. The recovered evaluator returned eligible at 20:21 on 3 December. The deployed commit's test `localTimeStr < startTime || localTimeStr > endTime` skips every minute for that reversed interval. |
| Account and usage | Campaign daily cap 150, profile daily cap 10, campaign counter zero, last send date null. Zero historical sends for this campaign. The owner had six historical accepted-status rows and zero in December. The recovery subscription, monthly reservation ledger and plan are unavailable in the hosted REST schema. A read-only Auth admin lookup confirmed creation on 3 September. The recovery trial would expire on 17 September. This workspace therefore needs a valid entitlement before delivery. |
| Discovery and drafts | No hosted recovery task, business or contact relations are visible. Business matches, classifications, approvals, suppressions and draft counts for the original campaign cannot be reconstructed from those absent records. The replacement workflow uses operator discovery and explicit draft approval. Activation alone schedules no recipients. |
| Queue and delivery | The target returned 404 on the observed run. Missing queue/claim tables and RPCs would block the recovery implementation even at the correct URL. There are no usable recovery sender records in the exposed schema. The legacy sender-connected flag is true. Gmail scopes, revocation and provider acceptance for that mailbox remain unknown. |
| Infrastructure | GitHub Actions wakes Next.js HTTP handlers. PostgreSQL job/task tables implement the queue. vercel.json defines no schedule; the repo registers no Supabase Cron job, pgmq queue or Edge Function. The hosted SQL catalog has not been inspected. The new workflow is still local. |

## G. Verification results

| Check | Expected | Observed | Result |
|---|---|---|---|
| Lint and production build | Clean lint, all pages and routes compile | ESLint exit 0. Next 16.4.6 generated 44/44 pages; workspace-root warning only | PASS |
| Node suite | All assertions pass | 34 passed, zero failed, skipped or canceled. Includes populated legacy upgrade, tenant isolation, grants, scheduling, quotas, stale jobs, schema errors and sender failures | PASS |
| Native PostgreSQL contention | One winner for the last campaign and daily slot; opt-out after claim blocks dispatch | Separate database sessions satisfied all assertions | PASS |
| Portfolio browser | Authenticated save, persistent scan, displayed summary, usable writer input | Passed with real PostgreSQL/PostgREST, Chromium and controlled fixtures. A second acceptance run forwarded the controlled portfolio generation request to the real Gemini model, received HTTP 200, displayed the persisted summary and verified that the writer prompt included it. Invalid URL and duplicate rejected. An abandoned scan completed via POST /api/jobs. Legacy link-only save also passed | PASS |
| Live portfolio components | Fetch public HTML and generate structured facts with configured Gemini | Public HTTPS HTML fetched. An example page with no usable portfolio facts produced a clean failure. A separate real Gemini call extracted the published name, WordPress and Lantern catalogue from controlled text. An earlier provider request failed transiently | PASS, component tests |
| Discovery and contacts | Search real metadata, classify, bookmark, import and review | Bristol pilot, legacy read-only pilot fallback, manual entry, CSV, duplicate handling and campaign-bound approval passed in the authenticated harness | PASS |
| Live OSM | Return real businesses | Geocoding reached the interpreter. Configured Overpass returned 502 | FAIL |
| Scheduler, jobs and receipts | Dry run has no handoff; worker records acceptance and accounting | Zero handoffs in dry run. Local scheduler sent two approved jobs to the controlled Gmail fixture. Stored provider message/thread IDs, email log and two reservations verified | PASS, simulated provider |
| Health and schema failure | Authenticated healthy and degraded states, safe errors | Dashboard displayed successful recovery reads after migration. Injected missing RPC/table produced DATABASE_MIGRATION_REQUIRED, partial health and a correlation ID. Anonymous access returned 401 | PASS |
| Failure recovery | Scope, suppressed recipient, expired grant, quota and uncertain send handled | Fixture tests cover revoked refresh token, definitive 403, lost provider response, task retries and missing AI configuration. Uncertain dispatch was held | PASS |
| npm run doctor on configured database | Detect legacy schema without mutations | Auth settings and Gemini model metadata returned 200, Overture snapshot passed; missing objects and portfolio 42703 produced expected exit 1 | PASS as diagnostic; database FAIL |
| Dependency audit | No high severity findings | npm audit --audit-level=high reported zero known vulnerabilities | PASS |
| Real Gmail/SMTP acceptance, inbox and real reply | Receipt, matching provider record and consented mailbox response | No migrated staging mailbox, recipient authorization or approved market supplied. External delivery not exercised | BLOCKED |
| Hosted RLS, migrated dashboard and scheduler cutover | Verified on production after approval | No production SQL or deployment performed | BLOCKED |

The repeatable browser harness uses simulated Supabase Auth and provider responses with real database roles. The additional live Gemini run forwarded only the synthetic portfolio prompt from a temporary test copy. It runs in a disposable source copy to avoid interfering with the developer's running Next server. Local tests cannot certify live OAuth consent, a production schedule, mailbox delivery or coverage beyond the measured pilot.

## H. Ordered release and acceptance checklist

1. In Supabase **Project → Database → Backups**, identify a restorable backup and restore into a separate staging project or use an existing sanitized clone. Keep real mail and scheduled delivery disabled on that clone. In **SQL Editor → New query**, run [preflight.sql](../supabase/preflight.sql) there and read-only on the intended project. Compare row counts, triggers, constraints and policies. Missing/type mismatch, unsupported required email-field and orphan-send result sets should be empty. If the cron catalog exists, run `select jobid,active,schedule from cron.job order by jobid;` and identify any independent scheduler before enabling a replacement.
2. From the repository root, use the Supabase CLI to target **staging**. Use its Project Reference from **Project Settings → General**. Review migration history alongside existing objects. The hosted REST check exposed none of the recovery resources. A database with objects already present but untracked needs its history reconciled against the matching SQL on the clone. Do not rerun untracked DDL or mark it applied solely by filename.

   ```powershell
   npx supabase login
   $stagingRef = Read-Host 'Staging project reference'
   npx supabase link --project-ref $stagingRef
   npx supabase migration list --linked
   npx supabase db push --linked --dry-run
   # On the disposable staging clone, once the listed files match section C
   npx supabase db push --linked
   npx supabase migration list --linked
   ```

   For an empty test installation only, first initialize the legacy baseline from supabase/bootstrap/fresh.sql. Existing installations already have the baseline. If the schema remains stale after a successful commit, run `notify pgrst, 'reload schema';` in SQL Editor. [Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-db-push)
3. Set the three Supabase variables for the staging app to that same staging project. Use the [environment table](ENVIRONMENT.md) for the remaining values. In Vercel **ColdE → Settings → Environment Variables**, scope staging values to the intended Preview environment and set NEXT_PUBLIC_APP_URL to its actual HTTPS origin. Provide the snapshot at a readable path **inside the deployed server artifact** before setting OVERTURE_SNAPSHOT. For a self-hosted app, mount the file there. Keep the local pilot and its source attribution together. OSM requires approved reachable geocoder and interpreter endpoints.
4. In Supabase **Authentication → URL Configuration**, allow the staging app's `/auth/callback`. For Gmail, in **Google Cloud → APIs & Services → Library** enable Gmail API. Under **Credentials → OAuth 2.0 Client IDs → Web application**, register the exact staging origin plus `/api/gmail/callback`. Configure consent and test users for the chosen sending scope. In ColdE **Settings → Sender Email**, connect the staging sender. Only enable GMAIL_REPLY_SYNC and GMAIL_METADATA_APPROVED after [Google review](GOOGLE_VERIFICATION.md), then reconnect with explicit opt-in. For SMTP, configure SMTP_ALLOWED_HOSTS and use Settings to verify the authorized TLS mailbox.
5. Use a controlled staging account with a valid entitlement. Existing accounts retain their original trial clock. Use a genuinely authorized test contact and approved country in APPROVED_DELIVERY_COUNTRIES. In **Discovery & contacts**, add/import the contact, verify the relationship, record evidence and approve. Select **Draft for a campaign**, choose the isolated campaign in the composer, choose an authorized purpose, preview and approve the exact message. On **Dashboard → Campaign health**, choose **Test schedule without sending**. Confirm a ready decision.
6. In the isolated staging workspace, verify one pending controlled job and no other due messages. With its CRON_SECRET already loaded into the process environment from your secret store, invoke the staging worker once. Check one provider receipt, one accepted log entry, usage and the recipient inbox. A later delivery failure or a genuine reply requires provider/mailbox evidence. Leave uncertain jobs held until reconciled.

   ```powershell
   $stagingOrigin = Read-Host 'Approved HTTPS staging origin'
   $workerHeaders = @{ Authorization = 'Bearer ' + $env:CRON_SECRET }
   Invoke-RestMethod -Uri "$stagingOrigin/api/scheduler?dry_run=1" -Headers $workerHeaders
   # Isolated staging with the approved test job only
   Invoke-RestMethod -Uri "$stagingOrigin/api/scheduler" -Headers $workerHeaders
   Invoke-RestMethod -Method Post -Uri "$stagingOrigin/api/jobs" -Headers $workerHeaders
   ```

7. For production, review the exact 17 files and dry-run output from section C, the intended host, restore point, sender reconnection plan and entitlement for the original campaign. **Production migration, push, deployment and scheduler cutover require your approval.** After approval, apply only pending files using the same CLI sequence linked to the approved production reference. Populate production-scoped settings with stable production keys, deploy the approved revision, then verify the authenticated pages and dry run. In GitHub **ColdE → Settings → Secrets and variables → Actions → Variables**, set **COLDE_APP_URL** to the verified deployment origin. Under **Secrets**, align **CRON_SECRET** with that deployment. Enable one scheduler, inspect an actual run's HTTP results and confirm both worker completion times advance.
8. If cutover fails, pause scheduler invocation first. Preserve sender keys, receipts, logs and pending/uncertain reservations. Roll the app back only to a revision compatible with the current grants and queue; the old sender loop is unsafe to re-enable. Rehearse restoring the backup to a separate project and compare identifiers and provider receipts before considering a production restore. A restore can discard intervening writes and cannot undo mail already accepted. Obtain separate approval before that operation.

## I. Production readiness and resumption point

Verified locally: portfolio persistence and recovery, worker processing, contact review, real pilot business discovery, synthetic provider handoff, database isolation and dashboard health. Real Gemini generation also passed inside the isolated authenticated portfolio workflow. The durable pipeline has not run on the hosted project.

Blocked by database and release approval: hosted recovery schema, deployment, encrypted sender setup, live campaign processing and production dashboard certification. Blocked by provider or account evidence: hosted Gmail/SMTP and reply handling, chosen delivery markets, account entitlement, actual Vercel environment scopes and live Overpass availability. Browser-based scan rendering, licensed contact enrichment, mailbox verification and automatic contact acquisition are outside the implemented capabilities. A business observation still requires independent website review and an appropriately authorized contact.

Resume at section H with a staging SQL connection or clone, confirmed deployment origin, and a controlled sender and recipient. No external message, production data mutation, purchase, Git push or deployment occurred during this recovery.

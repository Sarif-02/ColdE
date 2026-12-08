# Recovery status

The [7 December production recovery report](PRODUCTION_RECOVERY.md) records the completed database migration, confirmed inbox delivery and outstanding release approvals.

Local implementation and controlled verification through 2 December 2026. Original checkpoint was clean main at `58732ba`. The existing design remains the UI baseline. Changes are in the working tree.

| Phase | Implemented and exercised locally | Remaining acceptance |
|---|---|---|
| Audit and baseline | Source paths, auth, providers, dependencies, workflow and schema gaps audited. Captured landing, pricing, auth, dashboard, wizard, settings, admin and log across themes and sizes. | Compare the live DDL and hosting variables in an approved staging copy. |
| Scheduling and delivery | IANA-local calendar, overnight and DST, skip diagnostics, next eligible tick, fail-closed secret, read-only dry run, bounded queue claims, quota reservations, provider ambiguity and receipts. | Measure production-sized throughput and reconcile legacy receipts and counters. |
| Discovery and contacts | Five city pilots, attributed Overture snapshot search, OSM adapter, external Google Maps review, evidence-based classification, business and contact CSV mapping, manual records, bookmarks, corrections, review and deletion. | Licence notices for distributed snapshots, representative national accuracy, approved OSM endpoint and operator market review. Mailbox verification service is optional and unconnected. |
| Background work | Independent persistent tasks for discovery, imports and drafts. Delivery uses transactional leases and ambiguity handling. Reply checks retain per-message progress. Webhooks and bounces deduplicate events. | Managed Supabase Cron/Queues replacement and load-tested cutover await staging. |
| Mail and privacy | User-bound Gmail OAuth state, encrypted service-only secrets, refresh/revocation, verified TLS SMTP, approved content and purpose, confirmed replies and opt-outs, permanent bounce handling, erasure and retention controls. | Controlled external mailboxes, Google scope approval where applicable, trusted inbound bounce gateway, migration of existing secrets. SMTP has no generic automatic reply synchronization. |
| Billing | Shared plan catalog and SQL contract test, 14-day trial and trial plan changes, active campaign and send allowances, test-only Checkout and portal, signed idempotent subscription updates. | Test-account Checkout, portal, payment-failure lifecycle and legal-entity eligibility. |
| UI and testing | Existing theme and layout preserved. Added account controls, native discovery/contacts, billing, scheduling diagnostics and follow-up approval. Public copy describes permission and review. Local SQL and browser integration exercised. | External account acceptance, higher-volume performance, manual accessibility review and explicit production approval. |
| Optional product work | Existing campaign metrics, contact search, bookmarks, status feedback and health diagnostics available. | Calendar booking, WhatsApp, multilingual reply assistant and broader product analytics are deferred until core provider acceptance. |

## Changed files

- `proxy.js` adopts the installed Next convention and retains the existing private-route matcher. `hooks/useAuth.js` selects public profile fields and separates the authenticated data request from the auth callback. `hooks/useWorkspaceLoad.js` prevents stale reads from an earlier page selection.
- `lib/recovery/schedule.mjs`, `worker.js`, `tasks.js`, `approve.js`, `result.mjs` and `api.js` contain schedule decisions, durable work dispatch, shared approval, authorization, rate limiting and error handling. `app/api/scheduler`, `jobs`, `health` and `emails` expose these services.
- `lib/recovery/contacts.mjs`, `imports.js`, `discovery.js`, `website.mjs` and `policy.mjs` validate imports and normalize evidence. `app/api/finder` and `contacts` expose search and owner-scoped mutations. `scripts/overture_pilot.py` reproduces aggregate measurements and optional snapshot generation.
- `lib/recovery/sender.js`, `security.mjs`, `unsubscribe.js`, `events.mjs`, `replies.mjs`, `draft.js` and `portfolio.mjs` implement the provider and privacy boundaries. `lib/mailer.js` exposes the shared mail service. Gmail, sender, bounce, reply, email-log, writer, portfolio, account and unsubscribe routes invoke them.
- `lib/recovery/plans.json`, `billing.js` and `app/api/billing` define pricing, checkout, portal and webhook processing. Landing pricing renders the shared catalog.
- `supabase/bootstrap/fresh.sql` describes a fresh installation. Ordered migrations add the recovery schema, private sender RPCs, RLS barriers, erasure, billing, reply detection, follow-ups, retention, legacy usage carryover, checkout reservations, bounce receipts and general tasks. Each migration is transactional. The original production schema was unavailable.
- The dashboard, campaigns, send, log, settings, portfolio and admin pages now use their respective protected services and handle loading and errors. The new discovery and billing pages, CampaignHealth and Followups reuse the dashboard components and tokens. `app/globals.css` adds responsive styles scoped to the new forms. Sidebar links expose these features.
- `.env.example`, the GitHub workflows, dependency manifests and tests provide local setup and checks. The Next-generated instruction block was retained. The seven recovery documents and the Overture report describe evidence, configuration and release gates.

No provider acceptance, live subscription, national market coverage or production deployment is asserted.

## 3–4 December incident recovery

The [recovery report](RECOVERY.md) records live schema and scheduler evidence, the local fixes, test results and outstanding production approvals. The [environment inventory](ENVIRONMENT.md) records which integrations were present, verified or unavailable. Resume at the staging-clone rehearsal in section H of the report.

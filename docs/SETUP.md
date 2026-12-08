# Local setup and release checklist

The existing production database has all 18 migrations. See [the 7 December release status and mailbox setup](PRODUCTION_RECOVERY.md) for the current deployment and regional import procedure.

For the 3 December incident, use [the recovery report and ordered release procedure](RECOVERY.md) and [the verified environment inventory](ENVIRONMENT.md). Run `npm run doctor` before starting the app or waking a worker. It reads Auth settings, the service-visible REST contract, Gemini model metadata, the local extract and recorded worker activity. It performs no migration, billable generation or delivery.

## Local development

Use a supported recent Node release, run `npm ci`, copy `.env.example` to `.env.local` and use a dedicated development Supabase instance. Set the public URL and anonymous key, service-role key and application origin. Never copy production secrets into browser fixtures. Run `npm run dev` and open the printed local address. The landing and auth pages can render without mail or billing credentials. Dashboard features report their missing configuration.

For an empty Supabase database, first run `supabase/bootstrap/fresh.sql`, then apply all files under `supabase/migrations` in filename order. The bootstrap intentionally fails if the legacy tables already exist. For an existing project, skip bootstrap, inspect a schema-only export, then rehearse on a disposable copy. Verify UUID keys, user references, dates, default IDs, profile signup trigger, nullability of legacy email log columns, role grants and ownership. Do not apply these scripts directly to an unreviewed production database.

Set `CRON_SECRET` to a high-entropy value and `SENDER_ENCRYPTION_KEY` to 32 random bytes encoded in base64. Store `UNSUBSCRIBE_SECRET` independently and preserve it across restarts. Provide an explicit reviewed set of ISO codes in `APPROVED_DELIVERY_COUNTRIES`. Keep secrets out of Git and logs. Rotating the sender key requires a controlled decrypt/re-encrypt migration. Reconnect legacy mailboxes so their secrets are encrypted and their old profile fields cleared.

Configure Supabase Auth redirect URLs for `/auth/callback` and enable the intended login providers. Configure the Google mailbox OAuth client separately with the exact `/api/gmail/callback` URL. Enable Gmail API and consent scopes appropriate to the deployment. Leave reply sync off until metadata consent is authorized. Enter approved TLS SMTP hostnames in `SMTP_ALLOWED_HOSTS`. Use the authenticated mailbox as the sender. Configure Gemini with the model available to your account. A manual template requires no model credentials.

Create the three monthly USD recurring test prices in the operator's Stripe test account. Set the secret test key, three price IDs and webhook signing secret. Register `/api/billing/webhook` for customer subscription created, updated and deleted events. Configure the customer portal to support the intended upgrades, downgrades and cancellation. Check price currency, recurring interval, payment failures, cancellation and remaining trial time in test mode.

The email writer defaults to `gemini-3.5-flash-lite` when `GEMINI_API_KEY` is set. Use `GEMINI_MODEL` to select another model. In `next dev`, signed-in users on the original database schema can generate an interactive preview directly. The development server enforces ten previews per minute per user when the database limiter is absent. Production and background drafts require the recovery migrations.

## Discovery pilot

Install `duckdb` and `fsspec` into an isolated Python environment. Run `python scripts/overture_pilot.py --output pilot.json --snapshot places.json`. The five city-center bounding boxes and release are defined in the script. The optional JSON snapshot contains a small sample per supported category. Keep it outside the public web directory. Set `OVERTURE_SNAPSHOT` to its absolute path. For broader operation, build and assess appropriately licensed city extracts. Set `OSM_GEOCODER_URL` to an approved Nominatim-compatible base URL and `OSM_OVERPASS_URL` to an approved Overpass interpreter. An empty response is a supported search result.

## Verification and operations

Run `npm run lint`, `npm test` and `npm run build` for the standard local checks. These checks can run without external service credentials.

To repeat the browser acceptance test, run `node tests/staging-e2e.mjs` from the repository root. The harness starts a fresh PostgreSQL cluster, applies the migrations, starts PostgREST and Next.js, and drives Chromium through the protected routes. It simulates authentication and uses local test accounts. Keep loopback ports 3491, 3492 and 3493 available. The database selects a free loopback port.

The harness uses three optional tools outside the application dependencies. Set `COLDE_TEST_EMBEDDED_MODULE` to the absolute path to the JavaScript entry point of a locally installed `embedded-postgres` package, `COLDE_TEST_POSTGREST` to the PostgREST executable and `COLDE_TEST_BROWSER` to a Chromium or Edge executable. On Windows, make the matching PostgreSQL client DLLs available to PostgREST on `PATH`. Set `COLDE_TEST_SCREENSHOTS` to an output directory to save populated dashboard screenshots.

Run `npm test`, `npm run lint`, `npm run build` and `npm audit`. The default test suite uses local PostgreSQL-compatible WASM and mocked mail, with no external deliveries. The independent concurrency check runs against an entirely empty loopback database named `colde_recovery_test` with an admin test role allowed to create the fixture roles. Set `COLDE_TEST_DB_URL` and, if needed, `COLDE_TEST_PG_MODULE` to a locally installed pg module. Run `node tests/concurrency.mjs`. Use an isolated cluster because the test creates roles at cluster scope.

For scheduler diagnostics, issue a GET to `/api/scheduler?dry_run=1` with the configured bearer secret on staging. Check skipped states in Campaign health. A dry run never sends. Confirm the GitHub Actions repository variable `COLDE_APP_URL` and matching scheduler secret refer to the intended approved host before enabling the workflow there. Review unknown provider outcomes in the provider's records before changing a job. Never automatically retry an ambiguous dispatch.

The optional trusted mail relay sends a POST to `/api/bounces` with JSON fields event_id, user_id, message_id, email and dsn_status. Use confirmed permanent 5.x.x notifications. Send the Unix timestamp in x-colde-time and the hex HMAC-SHA256 of timestamp, a period and the exact raw JSON in x-colde-signature. Keep BOUNCE_RELAY_SECRET only on the gateway and server. A match requires the workspace, stored provider receipt and recipient.

Retention is an operator operation. Preview `colde_retention(days,true)` in staging, review the cutoff and separately approve applying it. Suppression and unresolved outcomes survive message-content expiry.

## Before production

1. Export the actual schema, compare grants, test all migrations and practice restoring the previous app and database snapshot. Preserve provider receipts before any rollback. Simply reverting code cannot undo provider handoff.
2. Test a real controlled owner and a separate tenant in staging. Exercise signup, sign-in, SMTP verification, Gmail connect, revocation, a consented delivery, inbound reply, bounce and unsubscribe. Confirm the provider record agrees with the local log.
3. Verify Stripe account eligibility, test checkout, portal, signed webhook retries and paid-to-expired transitions. Approve market policies, privacy disclosures, attribution, retention duration and deletion workflow.
4. Review scheduler throughput and run logs at expected load. Dry-run any new Supabase Cron/Queues worker alongside the existing wake-up source. Retain a single active delivery path.
5. Obtain explicit authorization to deploy, migrate production data or push changes. Production traffic has not been enabled by this recovery.

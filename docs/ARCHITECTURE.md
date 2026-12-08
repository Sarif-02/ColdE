# ColdE architecture

The Next.js App Router serves the existing public pages and authenticated dashboard. Supabase Auth supplies the identity. Browser data reads use the user's session and RLS. Trusted route handlers revalidate the identity with getUser before using the server-only service key. The admin account endpoint separately checks the role. Public profile columns are explicitly granted. The SMTP password and Gmail tokens belong in a service-only encrypted sender record. Existing mailbox connections require reconnection during an approved cutover.

## Message lifecycle

1. A business observation includes a provider, source identifier, geographic selection, date and website evidence. No discovery endpoint returns contact addresses.
2. Contact import accepts authorized data and records its source. A reviewer confirms the business relationship and permission. Eligibility is evaluated separately from syntax, verification, country and freshness. Imported addresses start unreviewed.
3. The operator previews a message, selects its purpose and approves that exact subject, message and recipients. Single and bulk routes converge on the same queue. A stable business key deduplicates repeated approvals.
4. GitHub Actions invokes the scheduler at half-hour intervals. The worker processes a bounded number of targets. A campaign must pass its IANA-local calendar and time window. An overnight window belongs to its opening day. A day cap uses the actual local delivery date. Ending dates are inclusive and closing times exclusive. A dry run reads eligibility and returns reasons without changing queue state.
5. PostgreSQL locks jobs with SKIP LOCKED and locks a workspace subscription row to serialize competing reservations. The trial, active campaign allowance, monthly allowance, sender configuration, approval, market, suppression and daily cap govern delivery. Usage is a ledger independent of contact erasure. Expired preparation leases may retry. A worker marks dispatch before the first provider request. A lost response or interrupted dispatch retains the reservation and moves to uncertain. Never reset an uncertain job to pending without independent provider evidence.
6. Gmail and SMTP receive a single plain-text MIME message with the selected mailbox identity. Delivery confirmation records the receipt, thread when supplied, application log row and campaign counter together. SMTP acceptance and Gmail acceptance record provider handoff. Inbox delivery can fail later.
7. Optional Gmail metadata sync correlates the sent message and recipient within a thread. A confirmed reply blocks earlier queued messages to that recipient. Follow-ups become available for review after the campaign delay. Confirmed permanent bounces and unsubscribes suppress an address for the sender's workspace, across campaigns.

## Storage and clock boundaries

Recovery data is separate from the original public tables. The migrations cover plan definitions, subscriptions, contacts, approval evidence, suppressions, senders, jobs, usage, campaign runs, bookmarks, audit events and webhook receipts. Plan contract tests compare the immutable SQL seed to the public JSON catalog. Change both in a reviewed migration. Paid and trial time is determined on the server. Monthly reservations use UTC calendar months. Trial expiry is tied to account creation and does not restart on plan changes.

The database contract for a new installation is in `supabase/bootstrap/fresh.sql`. A live database may have different types, defaults, constraints and legacy grants. Obtain its schema-only export and reconcile before applying migrations. Owner-scoped clients and sensitive column grants complement route-level authorization.

## Provider boundaries

Overture is an operator-built, release-pinned snapshot. The read path filters country, city and category. OSM uses operator-approved geocoding and Overpass endpoints. Google Maps provides an external review link. The application stores its own observations and bookmarks. Gemini supplies drafts or summaries, with explicit provider failures. Stripe Checkout and the customer portal use test-mode credentials. Signed subscription events persist entitlements.

The approval queue is transactional PostgreSQL. Supabase Cron and Queues are possible managed wake-up and event-transport services. A message lease alone cannot establish whether a provider accepted an interrupted request. Preserve the dispatch state and receipt ledger across a transport cutover. Discovery, CSV imports and draft generation use separate durable task kinds. The interactive request attempts the first lease. The jobs endpoint resumes interrupted or transient failures up to three attempts. A worker normalizes provider observations before returning the result. Reply synchronization maintains separate per-message progress. Usage accounting commits synchronously with delivery reservations. Dashboard analytics read this ledger directly.

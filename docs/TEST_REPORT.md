# ColdE recovery verification

See the [7 December verification results](PRODUCTION_RECOVERY.md#release-status) for the production database and real Gmail test.

Local runs on 1–2 December 2026. All mail transport tests used local fixtures. Billing verification used simulated signed events. The Overture pilot read public, release-pinned data.

| Check | Observed result |
|---|---|
| Baseline lint | 8 errors and 8 warnings. |
| Final lint | Passed with zero findings. |
| Node test suite | 27 passed, 0 failed, 0 skipped. Includes executable SQL migrations in PGlite. |
| Native PostgreSQL | Fresh bootstrap and recovery migrations applied to a disposable cluster. Two concurrent sessions competed for the final campaign slot and the final daily delivery allowance. Exactly one succeeded in each race. An opt-out after the lease stopped dispatch. |
| HTTP and browser integration | Passed with Next.js, local PostgreSQL, PostgREST 16.6, Edge/Playwright, a simulated Supabase Auth endpoint and fixture accounts. The app used its real protected routes and actual database grants. |
| Production build | Next.js 16.4.6 compiled and generated the application routes successfully. |
| Dependency audit | The baseline had 15 findings including 2 critical and 5 high. The final npm audit reported 0 known vulnerabilities. |
| Visual baseline | 15 routes or states × 4 widths × 2 themes, 120 checks. |
| Final visual suite | 17 routes or states × 4 widths × 2 themes, 136 checks. No horizontal overflow or browser page errors reported. |
| Automated accessibility | 34 light-theme axe scans at 375 and 1280 px across the public, dashboard and admin states. No violations of the selected WCAG A/AA rules reported. |
| Real open-data pilot | All five city boxes completed. 66,253 records, 55,460,867 bytes of Parquet ranges and 111.79 seconds for the final aggregate run. The search adapter also returned five attributed bakery records in each city from an independently generated snapshot. |

## Coverage

- Calendar decisions include missing and invalid configuration, local start and end dates, exact closing time, overnight weekdays, DST and future eligible ticks.
- Delivery tests cover fail-closed authorization, tenant-bound authenticated encryption, missing SMTP authorization, revoked Gmail refresh tokens, MIME generation, provider IDs, uncertain outcomes, duplicate approval, interrupted leases, quota reservation, expired subscriptions, monthly limits and tenant ownership.
- Contact and provider tests cover CSV mapping, quoted fields, invalid addresses, source attribution, website uncertainty, search failures, reply-to-thread matching, scoped opt-outs, permanent bounce matching and duplicate webhook events.
- The HTTP integration exercised registration, login, trial-plan changes, actual contact form submission, human review, duplicate import, manual draft preview, idempotent approval, authenticated dry run, suppression, contact deletion, admin denial, missing discovery configuration, business CSV import and account deletion with reauthentication. It checked background task completion and the stored dashboard counts.
- SQL tests cover stale, successful and retried operations, subscription event order, task lease expiry/retry ceilings, credential column restrictions and RLS. The independent native run exercises concurrency across separate PostgreSQL sessions. The unit suite's WASM database uses one engine.
- The application and tests distinguish zero provider matches from service failure. Mail delivery to external mailboxes, restricted Google permissions, checkout redirects and actual card lifecycle events still require controlled external accounts.

## Screens and comparisons

The archive at `docs/qa/visual-recovery.zip` contains the before and after desktop/mobile screenshots, the comparison manifest and eight populated billing/discovery integration screenshots. The evaluated widths were 375, 390, 768 and 1280 px. Pricing was included in the full-page landing capture. The auth, dashboard, campaign wizard, campaign management, send, log, portfolio, settings and admin surfaces were included. New discovery and billing pages have after captures.

Across the 30 matching desktop/mobile screenshots per theme, 16 light and 17 dark screenshots matched exactly. The remaining captures include intended changes to navigation, permission and follow-up copy, campaign diagnostics, approval controls and differing dynamic content. A pixel difference is recorded as a difference, without claiming that all changed pixels have been manually adjudicated. The local screenshot harness used a read-only auth fixture. The separate HTTP acceptance harness exercised persisted records.

## Bugs exposed by local verification

- The first lease-recovery test exposed an ambiguous SQL alias. Expired preparation leases now release the original reservation before retry.
- Browser-to-PostgREST testing exposed a service-role access problem when deriving trial dates from Auth. A narrowly granted fixed-search-path function handles that operation.
- The dependency upgrade exposed outdated data-loading effects. The updated reads discard stale page results, and the final lint run passed.
- A public object-store range read was interrupted while collecting candidate duplicate counts. The bounded retry completed all five boxes. The report contains completed measurements.

## Email preview regression check on 3 December 2026

The configured database's read-only schema exposed neither the recovery rate limiter nor the task queue. A read-only Gemini model lookup confirmed that the configured key could see the default writer model. The local browser harness exercised an authenticated writer with those missing database objects, displayed the missing-key error and rendered a manual preview. It also verified the local rate limit and the migrated draft path. Mock Gemini responses covered key-only configuration, a model override and quota exhaustion. The expanded suite passed all 29 tests. Lint and the production build passed.

## Release evidence still required

Rehearse against a sanitized copy of the actual Supabase schema with its existing constraints, triggers and data. Test Gmail consent, revocation, controlled send/receipt, a true reply, the deployed SMTP relay or DSN gateway, and Stripe test account checkout, portal, cancellation and payment failure. Validate target hosting runtime, mail provider quotas, alerting and throughput. Scan the deployed app with representative content and assistive technology. No production deployment or hosted database mutation was performed.

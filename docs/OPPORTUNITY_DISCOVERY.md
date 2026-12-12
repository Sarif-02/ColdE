# Opportunity discovery

## Release and data

Apply `202612110001_opportunities.sql` after the 19 existing migrations, then deploy the matching application. The migration computes a stored website status for existing regional places and creates the search index. The table update needs a deployment window if the directory grows substantially. Existing campaigns acquire membership only through an explicit save or link. The delivery workflow has its own controls.

The New York restaurant check used release `2026-11-18.0` in the box from 74.014° W, 40.706° N to 73.998° W, 40.722° N. The hosted staging and production extracts had the same digest. These numbers describe this area only.

| Source evidence | Restaurants | With an email field | Attributed role addresses in staging |
| --- | ---: | ---: | ---: |
| Independent website | 113 | 34 | 17 |
| Social only | 63 | 18 | 1 |
| Unconfirmed | 108 | 4 | 0 |
| Third-party only, unavailable or reviewed absent | 0 | 0 | 0 |
| All | 284 | 56 | 18 |

The default search returned 171 unique IDs on four pages. Brooklands Cafe had the one published role address among them. Its mailbox is unverified. Website evidence describes URLs supplied by the source. A reviewer checks identity, location and current evidence before recording an unavailable site or an unsuccessful search. Example sites hosted on a builder subdomain can qualify as independent. The classifier makes no outbound requests to business URLs.

## Refresh a market

Use an operator environment with Node, the installed application dependencies, Python, DuckDB and fsspec. Keep extracts under the ignored `.local-data` directory. Set `OVERTURE_IMPORT_URL` and `OVERTURE_IMPORT_SERVICE_KEY` for the intended database. The following PowerShell command can run as a recurring operator task from the repository root. Set the release to the approved publication and supply the intended origin independently.

```powershell
python scripts/overture_region.py --market "US/New York" --release 2026-11-18.0 --output-dir .local-data/regions --import-origin https://PROJECT_REF.supabase.co
```

Omit `--import-origin` to inspect a file before importing. For another supported country and city, use one `--market "CC/City"` with `--bbox WEST SOUTH EAST NORTH` in decimal degrees. Each side must be at most 0.25°. The existing importer enforces 10,000 places and 8 MiB per extract. Repeating a matching release is idempotent. Changed boundaries or content need a new release or a distinct region name. Active releases switch transactionally per market. To restore a prior installed release, run `select public.colde_activate_region('US','New York','2026-11-18.0')` with operator access. Each release has its own contact candidates.

## Review and load the contact subset

```powershell
python scripts/overture-contacts.py .local-data/regions/US-new-york-2026-11-18.0.json .local-data/ny-restaurant-contacts.sql --category Restaurant
```

Review the private output and source attribution. Use the database operator connection for the selected target to execute the reviewed file with `psql -X -v ON_ERROR_STOP=1 -f .local-data/ny-restaurant-contacts.sql`. This import uses feature ID, release, location, name, category and source record. The extractor requires a single qualifying Meta source for the field under CDLA-Permissive-2.0. The coverage file stores per-ID presence flags. Keep both files out of version control. [Overture attribution](https://docs.overturemaps.org/attribution/#places)

Discovery displays candidates after suppression checks. Saving a contact, recording permission, reviewing a draft and approving a job are separate actions. Campaign draft counts show current unapproved previews within the existing task retention period. An approved job retains its own message and receipt.

## Verify the release

Use the local harness setup in [SETUP.md](SETUP.md). Set `COLDE_TEST_REGION` to the real regional JSON file and `COLDE_TEST_CANDIDATES` to its trusted operator-generated SQL file. The latter executes only in the disposable local test database. Run `node tests/staging-e2e.mjs` with both variables to include candidate lookup and campaign handoff. Authentication, Gemini and Gmail use controlled fixtures in this harness. Confirm campaign delivery separately with a read-only scheduler dry run.

## Acceptance record, 12 December 2026

Production at `53d3a3d` had 5,634 businesses across ten regional extracts and 19 migrations. The restaurant campaign had an empty city, zero business recipients, zero drafts, zero jobs and zero sends. One business was bookmarked at workspace level. The Starter owner account had Gmail connected and one monthly unit used. Its shared allowance is 10 per UTC day and 200 per month. The campaign setting of 150 cannot override the account limit. The production scheduler dry run checked one campaign, returned `country_policy_missing` and sent zero. The GitHub workflow was manually disabled.

Staging received migration 20 and the 18 New York role addresses. Lookups returned one candidate each for Brooklands Cafe in New York and Domus.churrascaria, Toastie Queens and Two Ways Coffee & Bakes in Bristol. The adapter returned an empty result for a mismatched business identity and a place without candidates. All returned addresses had source, license and date metadata. No verification service was configured. An email field was present for 22 of the 171 opportunities, and only one passed the role and attribution checks.

The authenticated local test saved an opportunity from a campaign, recorded an inconclusive review, linked an authorized fixture contact, generated a portfolio-based preview, approved it and observed one pending campaign job. A dry run made zero handoffs. The simulated scheduler run recorded a message ID, thread ID, log entry and usage for the campaign job and also processed the separate direct-message fixture. The concurrency test verified that two simultaneous claims reserved one allowance unit and suppression before dispatch prevented delivery.

## Changed files

| Area | Paths |
| --- | --- |
| Search, review and contact APIs | `app/api/finder/businesses/route.js`, `app/api/finder/emails/route.js`, `app/api/contacts/route.js` |
| Workspace | `app/dashboard/discovery/page.jsx`, `app/dashboard/campaigns/page.jsx`, `app/dashboard/emails/page.jsx`, `app/globals.css` |
| Business logic | `lib/recovery/directory.js`, `website.mjs`, `contact-providers.js`, `tasks.js`, `draft.js` in the same directory |
| Regional data | `scripts/overture_region.py`, `scripts/overture-contacts.py`, `supabase/migrations/202612110001_opportunities.sql` |
| Verification | `tests/regional-directory.test.mjs`, `tests/operator-release.test.mjs`, `tests/staging-e2e.mjs`, `docs/OPPORTUNITY_DISCOVERY.md` |

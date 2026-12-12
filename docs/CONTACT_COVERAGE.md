# Business contact evidence and provider decisions

12 December 2026 · Overture Places 2026-11-18.0 · Production and isolated staging samples

## How many usable candidates did the pilot find?

The three restaurant samples contain 632 restaurants. The current classifier surfaced 317 opportunities. Of these, 43 had an email field and four yielded a general-role candidate with qualifying source evidence. No recipient permission or delivery follows from this result. No mailbox was checked by a live verifier.

| Restaurant sample | Restaurants | Website opportunities | With email field | Qualifying opportunity records | All role records / distinct mailboxes |
|---|---:|---:|---:|---:|---:|
| New York, production |284|171|22|1|18 / 17|
| London, staging |272|92|10|2|25 / 23|
| Mumbai, staging |76|54|11|1|5 / 5|

The opportunity candidates break down as follows. New York has one among 63 social-only records and zero among 108 unconfirmed. London has one among 54 social-only and one among 38 unconfirmed. Mumbai has one among 53 social-only and zero among one unconfirmed. The original classifier returned 53 Mumbai opportunities before the additional ambiguous hosts were recognized. No independent website absence was confirmed by a completed review in these source samples.

The extended role list added one London restaurant with an independent site. No target opportunity gained a mailbox in these three samples. The three older Bristol candidates belong to a separate small pilot. Records that share a mailbox must be deduplicated before contact review.

## Source field measurements

Each cell gives businesses / businesses with an email field / businesses with an original role pattern. All seven categories are included. Counts were recorded by the extractor **before** URL sanitization, database classification and the later host changes. Production search counts come from the database in [the release report](READINESS_2026-12-12.md). Differences include ambiguous URLs and multiple evidence channels. The extract contains aggregate flags only. It cannot be used to reconstruct per-record email values. Third-party-only, reviewed absence and unavailable had zero records at this measurement step.

| City | Independent | Social only | Unconfirmed |
|---|---:|---:|---:|
| AE Dubai |163/77/40|131/37/12|12/5/0|
| AU Sydney |684/296/133|286/65/17|14/6/1|
| CA Toronto |377/130/54|69/18/3|7/2/1|
| DE Berlin |201/95/47|30/6/3|34/2/1|
| FR Paris |372/128/42|149/31/6|149/5/3|
| GB Bristol |211/65/25|49/15/3|36/2/1|
| GB London |562/178/86|110/23/6|101/2/2|
| IN Mumbai |57/32/7|100/29/3|0/0/0|
| NZ Auckland |286/189/65|125/47/6|2/1/0|
| SG Singapore |563/269/91|532/165/25|19/14/1|
| US New York |458/188/89|148/47/4|161/7/1|
| ZA Cape Town |197/140/64|165/72/10|4/3/1|

The ten original extracts had 550 email fields and 99 original role-pattern matches across 2,122 potential opportunities at extraction. A role address can reach a single individual or an irrelevant department. More aliases alone did little to improve this sample. Do not use the ratio as a forecast for another location.

## Provider decisions

- **Overture Maps** supports place ID, name, geographic boundaries, category and source update time without a website. It has global contributions and uneven field completeness. ColdE extracts bakery, restaurant, cafe, dentist, gym, salon and florist data in the measured regions. Only reviewed Meta records with a single attributable email source, a matching source ID and CDLA-Permissive-2.0 were admitted here. Preserve release, source, license and notices on storage, commercial use and any redistribution. Do not infer rights for other sources. Bulk contact export is unavailable. Public release downloads have no per-lookup fee. Transfer, storage and operator capacity still cost resources. No mailbox, freshness or correctness guarantee. [Places](https://docs.overturemaps.org/guides/places/) · [Attribution](https://docs.overturemaps.org/attribution/#places) · [CDLA terms](https://cdla.dev/permissive-2-0/)
- **Authorized first-party data** works for any configured country through manual entry or mapped CSV. No domain, external lookup, or subscription is required. Save source, contact type and permission separately. The optional businessId matches the tenant's saved business, exact name and country. A branch must be identified by its own saved ID. Without an ID, an imported contact stays unlinked until corrected. Review the right to process, display, retain, share and contact for each source. Up to 500 rows and 128 KB per file, 12 imports per minute per account. Corrections clear prior review and verification. Live availability depends on supplied evidence.
- **Foursquare OS Places** is worth a separate authorized comparison. The international place schema includes a place ID, coordinates, categories, refresh date and optional primary email. No independent domain is necessary. Apache 2.0 permits commercial reuse and redistribution subject to its terms and notices. Access currently uses a free portal account and Iceberg catalog. No portal credentials or agreed local retention and customer display workflow were established here. Rate limits, freshness and usable role coverage for these samples remain unmeasured. No verification or permission. [Portal](https://places.foursquare.com/) · [Access](https://docs.foursquare.com/data-products/docs/access-fsq-os-places) · [Schema and license](https://docs.foursquare.com/data-products/docs/places-os-data-schema)
- **Foursquare hosted Places API** has separate terms. The standard license restricts prospecting and mass listings. Exclude this use unless a separate contract expressly covers it, including storage, customer display, export and communication purposes. Pricing and request volume would depend on that agreement. [API license](https://foursquare.com/legal/terms/apilicenseagreement/)
- **Data Axle** offers business IDs, geographic matching, status, names and category data with paid contact packages. A website is unnecessary. Prioritize a US and Canada evaluation. Do not assume Canadian parity, general-mailbox coverage or rights for other countries. Published business pricing for 3,001–100,000 records/month is USD 50 or 75 per thousand with add-ons starting at 30 per thousand. Obtain written terms for a sample, purpose, field provenance, currentness, accuracy, API limits, retention, redistribution, end-customer access and exports before integration. A mailbox validation guarantee was not established. [Business API plans and sales](https://www.data-axle.com/data-solutions/apis/)
- **Google Places and SerpApi** have geographic search capabilities. Google Places can return website information. The existing Google key and local SerpApi key establish neither retention rights nor permission to turn search results into a durable business list. No billable lookups were made. Keep manual identity review using the outbound Maps link. Any future licensed assessment must verify field-specific display, attribution, caching, rate limits, price and permission. SerpApi's own retention period does not grant downstream reuse rights. [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) · [SerpApi terms](https://serpapi.com/legal)
- **OpenStreetMap** is optional live discovery with explicit geocoder and Overpass endpoints, attribution and operator-approved service limits. No workspace contact harvesting is performed. Avoid systematic place downloads through the public geocoder. [Usage policy](https://operations.osmfoundation.org/policies/nominatim/) · [ODbL attribution](https://www.openstreetmap.org/copyright)

All provider access remains separate from communication approval. Unknown rights, absent contacts or missing identity evidence must leave the business available for review without creating an eligible recipient. No automatic outreach, guessed owner addresses or social profile scraping.

## Verification

| Option | Access, cost and operations | Privacy and evidence |
|---|---|---|
| [SendGrid validation](https://www.twilio.com/docs/sendgrid/ui/managing-contacts/email-address-validation/real-time-email-address-validation-overview) | [Email API Pro](https://www.twilio.com/en-us/products/email-api/pricing) starts at USD 89.95/month with 2,500 included validations. Confirm current entitlement and overages before activation. A sending key or trial alone does not establish access. Limit seven requests/second, five per user/minute and one per contact/minute in ColdE. | [API verdicts](https://www.twilio.com/docs/sendgrid/api-reference/email-address-validation/validate-an-email) map to provider valid, risky, undeliverable or unknown. Dashboard results are available for 30 days. ColdE records verdict, provider and time, expires the result for use after 30 days and retains the record until correction, refresh or deletion. A failed request returns an error and creates no positive result. |
| [ZeroBounce](https://www.zerobounce.net/solutions/developers) | Alternative validation API. Qualifying business-domain accounts may receive 100 free checks/month. [Pricing](https://www.zerobounce.net/pricing) lists pay-as-you-go starting at USD 39 for 2,000. Confirm limits, region and SaaS or reseller terms before enabling. | Supports additional outcomes such as catch-all. Review the [retention policy](https://www.zerobounce.net/docs/frequently-asked-questions/data-security-and-privacy/are-my-emails-stored-after-verification) for API usage and files, including deletion within 30 days and exceptions. No integration or live measurement. |

Neither option has independently measured accuracy, international mailbox coverage or delivery guarantees for these samples. Check processing terms, legal basis, deletion, transfer region and customer-facing integration rights before sending addresses to either provider. The SendGrid adapter requires a current reviewed general mailbox and a separate authorization to share the address. It skips suppressed records. No validation result updates consent, country policy or approval. See the [country review](INTERNATIONAL_POLICY.md).

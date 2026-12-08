# Providers and eligibility

## Business metadata

Overture Places contains optional websites, socials, contacts and confidence. Its feature ID and taxonomy identify a record. Missing metadata gives an unconfirmed website status. Provider-reported URLs are leads for human review. A directory, social page or unreachable URL alone cannot establish whether another independent site exists. Keep provider confidence separate from website evidence. The pilot reads contact fields only for aggregate counts. The optional search snapshot projects business metadata. Retain dataset-level attribution, source records, release, and applicable licenses before redistributing extracts. Foursquare and other contributors can have different notice requirements. [Places guide](https://docs.overturemaps.org/guides/places/) · [Schema](https://docs.overturemaps.org/schema/reference/places/place/) · [Licenses and notices](https://docs.overturemaps.org/attribution/) · [DuckDB examples](https://docs.overturemaps.org/getting-data/duckdb/)

OpenStreetMap information carries contributor attribution under ODbL. Public Nominatim has usage and bulk restrictions. Configure a suitable operated or contracted geocoder and Overpass service for application searches. ColdE does not default to public endpoints for production traffic. [OSM copyright](https://www.openstreetmap.org/copyright) · [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)

Use the Google Maps search link for manual review. Importing Places content into a permanent directory would require a different agreement and review. [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) · [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)

## Contact and mail

Manual and CSV sources must have permission for the intended use. The user records provenance, the business relationship and evidence. Syntax validation is local. Stored records remain unverified by a mailbox verification service. The automated delivery allowlist starts empty. An operator must assess the sender, the recipient jurisdiction, the permission evidence and the provider's acceptable use before enabling a country. The five pilot countries measure metadata coverage. They do not grant sending permission. Ten advertised geographic markets do not establish ten operational integrations.

Gmail integration supports recipient-requested information and existing client service. No automatic harvesting, guessing, sequenced cold blasts or provider switching. Google distinguishes sending scope from mailbox metadata access. Enable optional reply synchronization only after the appropriate consent, restricted-scope review and data-handling requirements have been met. SMTP is restricted to explicitly configured hosts with authenticated identity and TLS. [Workspace developer policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy) · [Gmail policies](https://www.google.com/gmail/about/policy/) · [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) · [OAuth web flow](https://developers.google.com/identity/protocols/oauth2/web-server)

User-generated unsubscribe links require confirmation on POST, avoiding accidental removal by link scanners. Reply checks use the original sent message and thread. SMTP has no generic inbox API. An operator-controlled mail gateway can submit signed permanent delivery notifications. Until that gateway is integrated, users can record a confirmed permanent bounce in the log. Do not advertise automatic bounce coverage for all mailboxes.

## Billing and operations

Stripe availability depends on the business entity, onboarding country and approved capabilities. The developer's time zone does not establish entity eligibility. Stripe documents invitation-based onboarding in India. Obtain account confirmation before selecting a live provider. The integration enforces test credentials, signed webhook events and configured recurring USD price IDs. [Supported countries](https://stripe.com/global) · [India availability](https://docs.stripe.com/india) · [Testing](https://docs.stripe.com/testing) · [Webhook verification](https://docs.stripe.com/webhooks)

GitHub scheduling remains the wake-up source. Validate the replacement independently and compare dry-run outcomes before proposing cutover. [Supabase Cron](https://supabase.com/docs/guides/cron) · [Supabase Queues](https://supabase.com/docs/guides/queues)

## Market review register

The application applies the stricter product rule of documented recipient permission, a reviewed business relationship, an allowed message purpose and a workspace opt-out for every enabled country. The operator records any additional jurisdiction-specific restrictions before adding a code. The current configuration ships with no enabled code.

| Market | Source for operator review | Release decision |
|---|---|---|
| United States | [FTC commercial email guidance](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business) | Confirm message classification, required sender identification, business address and unsubscribe handling. |
| United Kingdom | [ICO business-to-business marketing](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/) | Assess recipient and subscriber type, basis and preference records. |
| Canada | [CRTC anti-spam guidance](https://crtc.gc.ca/eng/internet/anti.htm) | Validate records of permission and prescribed message content. |
| Australia | [ACMA guidance](https://www.acma.gov.au/avoid-sending-spam) | Review permission, sender identity and unsubscribe operation. |
| United Arab Emirates | [UAE government data protection resources](https://u.ae/en/about-the-uae/digital-uae/data/data-protection-laws) | Obtain an assessment for the sender's jurisdiction and message channel. |

The remaining advertised markets require a separate assessment and provider coverage pilot. No market received release approval in this work.

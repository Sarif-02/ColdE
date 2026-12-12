# ColdE invited discovery beta

A verified administrator controls beta access from [Administration → Beta access](https://colde-indol.vercel.app/admin/beta). Registration alone does not unlock discovery, provider calls, imports, message approval or sending. No payment or Stripe configuration is required. Paid checkout and trial switching are disabled.

## Invite or grant

1. Set **Days of access** to 1–365 days. The default is 30. Check the intended recipient and the authorization to share an invitation.
2. For a new tester, enter their email and choose **Create invitation code**. Copy the code and its reference immediately. ColdE does not send an email. Share the code privately over an authorized channel. Under **My outstanding invitations**, use the reference to cancel a code. A code expires seven days after creation.
3. The tester [registers](https://colde-indol.vercel.app/signup) with that exact email, verifies their address, signs in and enters the code at [Billing](https://colde-indol.vercel.app/dashboard/billing) → **Activate free beta**. The access period starts when the code is redeemed. [Supabase Auth](https://supabase.com/docs/reference/javascript/auth-getuser) supplies the account identity. Keep email confirmation enabled.
4. For an already verified account, select **Grant beta access** directly. **Reset duration** sets a new end date measured from now. **Revoke access** blocks subsequent operations and background work. In-flight provider calls may already have started. Existing records remain available to their owner. Regranting never resets daily usage. Only a new direct grant can restore revoked or expired access.
5. Check the status, expiry, AI attempts and discovery pages in the accounts list. Verify a fresh login and a scan. Compare the displayed usage with Billing. Contact corrections, opt-outs, sender disconnection and account deletion remain available after beta expiration.

## Limits

| Setting | Default | Meaning |
| --- | --- | --- |
| Active campaigns | 1 | Database trigger enforces the plan at activation |
| `BETA_DISCOVERY_DAILY` | 20 | Search or automated page attempts per account, per UTC day. A regional page has up to 50 results. |
| `BETA_AI_DAILY` | 10 | Combined portfolio analysis and AI draft attempts per account, per UTC day. Manual templates use no AI units. |
| Communications | 0 | No mailbox connection, message approval, campaign delivery or automatic reply checks for beta accounts |

Optional limits accept integers from 0 to 999. An absent variable uses the default. Zero or malformed values disable that operation. Configure changes in [Vercel](https://vercel.com/dashboard) → project → Settings → Environment Variables → Production and redeploy. Each attempt reserves its unit atomically before execution, including retries and failures. Limits reset at 00:00 UTC. Provider quotas and costs still apply. If discovery stops at the limit, restart the plan after reset. Previously saved links remain deduplicated.

## Security and recovery

- The first grant inserts a zero-price, one-campaign, zero-message `beta` row into the existing private plan catalog. A conflicting definition blocks the grant. Existing owner Starter, checkout and paid records are protected. Only the server writes entitlements. No new schema or payment event is involved.
- The administrator must have a verified Auth email and the protected administrator role. The invite stores a digest binding 192 random bits, the normalized email and the duration. Conditional updates prevent replay. The issuer must still be an administrator. The invitation is consumed before grant, so interrupted requests fail closed. Check current access before retrying. Use a direct grant if necessary.
- Access changes compare the original subscription fields before updating. Revocation targets only active beta rows. Grant and audit writes are separate requests. If a response is interrupted, check the current subscription and the audit history before retrying. Treat the subscription as authoritative. Never include codes in URLs, support requests or logs.
- The application rejects legacy `trialing` records for service access. Migration 1 still creates a Starter trial on direct activation through the owner-scoped campaigns table. This can store an isolated campaign configuration without granting beta privileges. Before opening registration broadly, review a separate migration removing the implicit trial from `colde_campaign_limit`, requiring explicit active status there and in delivery SQL, and limiting direct campaign writes to entitled users. Preserve owner records and existing data. No such migration was applied here.
- Regression coverage lives in [beta tests](../tests/beta.test.mjs) and the [isolated browser harness](../tests/staging-e2e.mjs). The mail fixture moves to a separate non-beta entitlement before simulating provider delivery.

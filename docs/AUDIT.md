# ColdE recovery audit • 1 December 2026

Checkpoint `58732ba`, clean main matching origin/main before recovery. This is a source and local-runtime audit. The deployed schema, grants, hosting configuration, credentials, provider accounts and production logs were unavailable for inspection. No production query was made.

| Priority | Evidence at checkpoint | Consequence |
|---|---|---|
| Critical | Scheduler only checks its bearer value in production. Follow-up and replies interpolate an optionally missing secret. | Administrative work can be authorized incorrectly. |
| Critical | Profiles hold SMTP passwords and OAuth tokens in ordinary readable fields. Browser settings write these fields and the auth hook selects every column. | Mailbox secrets enter browser state where grants permit. Actual production access is unknown. |
| Critical risk | No versioned schema, RLS policies or database grants. Browser admin writes roles and limits. | Tenant isolation and privilege protection cannot be certified from UI checks. |
| High | Scheduler sends before recording, checks duplicates in memory, resets counters by UTC and updates with read/modify/write. | Worker overlap, retries and lost writes can duplicate delivery or exceed limits. |
| High | Scheduler omits start date, compares a date-only end as midnight, falls back to host time and skips overnight windows. It catches errors and continues. | Incorrect scheduling and unexplained zero results. |
| High | Scheduled discovery reads OSM contact fields, searches snippets for addresses, then generates and sends without review. | Missing consent and provenance, unapproved messages. |
| High | Manual delivery follows a separate path. Bulk and send route modules are empty. Follow-up runs independently. | Inconsistent controls and broken client actions. |
| High | Gmail connector lacks user-bound OAuth state. Callback writes tokens into profiles. Send-only scope conflicts with inbox reads. Reply detection conflates sender matches with thread replies and catches provider failure as an empty inbox. | Wrong connection, unsupported sync and inaccurate follow-ups. |
| High | Portfolio scanner fetches user-selected URLs and reads the full response. SMTP tester accepts arbitrary hosts and reads request body twice. | Outbound access risk and broken connection test. |
| High | Account, country, plan, approval and suppression gates are absent in delivery. No checkout or webhooks in source. | Commercial and privacy controls incomplete. |
| High | Scheduled workflow hardcodes colde.vercel.app while supplied deployment uses colde-indol.vercel.app. HTTP errors are logged as successful steps. | Execution on intended host unverified. |
| Medium | OSM city-radius search labels missing tags as no website, falls back to a different category, returns contact details. No checked-in data pilot. | Accuracy and advertised market support unproven. |
| Medium | Writer and scanner mix summaries/templates and provider responses. Manual route uses different Gemini model. Identity defaults refer to an individual. | Misleading output and sender identity. |
| Medium | Portfolio, campaigns, logs, dashboard, admin and settings use direct browser database access. Admin guard relies on profile role. | Deployed RLS and column privileges are essential. |
| Medium | No automated test script. Scratch scripts assume real services. Baseline eslint found 8 errors and 8 warnings. | Existing UI build success alone cannot establish correctness. |
| Low | Middleware convention is deprecated by installed Next, vercel.json defines no cron. | Maintenance and operator confusion. |

Login/signup use Supabase Auth and the auth callback exchanges a code for a session. The navigation middleware validates sessions for private routes. The dashboard and log read emails_sent, campaign wizard writes campaigns, settings reads profiles, portfolio writes portfolio_links and admins aggregate the same tables. daily_stats is updated separately from sends. Landing pricing was a local constant. Existing theme, paper tokens, dashboard layouts, assets, nav transitions and pricing design are the visual baseline. Pricing lives on the landing page. No standalone discovery, contacts or billing route existed.

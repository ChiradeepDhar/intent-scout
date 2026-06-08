# Advanced Phase Implementation

This phase moves IntentScout from a polished mock MVP toward a deployable SaaS foundation. The work is still intentionally demo-safe: it does not require Supabase, Reddit, Stripe, Resend, or OpenAI credentials to build and deploy.

## What Was Added

- Shared domain utilities for demo scans, environment readiness, list parsing, product naming, and CSV escaping.
- API routes for prospect-specific demo scans, opportunity reports, daily digest previews, and CSV exports.
- Dashboard links that expose these product workflows without turning the page into a marketing site.
- A health endpoint that reports integration readiness without leaking secret values.

## New Routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/demo-scans` | `POST` | Creates a prospect-specific monitor, lead, and report payload. |
| `/api/reports/opportunity` | `GET` | Returns a client-ready opportunity report preview. |
| `/api/alerts/daily-digest` | `GET` | Previews the daily digest payload. |
| `/api/alerts/daily-digest` | `POST` | Simulates digest queueing when email is configured. |
| `/api/exports/leads` | `GET` | Downloads a CSV lead export. |
| `/api/health` | `GET` | Reports app health and integration readiness. |

## Next Advanced Milestones

1. Add Supabase client factories and repository functions for monitors, leads, statuses, and workspace records.
2. Add auth and workspace bootstrapping so every user gets a default workspace and product profile.
3. Replace demo scan persistence with database writes.
4. Add compliant Reddit ingestion through official API access or an approved data provider.
5. Add background scan scheduling with Vercel Cron, Inngest, or Trigger.dev.
6. Add Resend email delivery for `/api/alerts/daily-digest`.
7. Add Stripe checkout, subscription state, and usage limits.
8. Add team/agency workspace boundaries before real client data is stored.

## Build-Safety Rule

External SDK clients must be initialized lazily inside getter functions. Do not create Supabase, Stripe, Resend, Slack, or Reddit clients at module scope, because `next build` may evaluate modules before production secrets are available.

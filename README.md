# IntentScout

IntentScout is a B2B Reddit lead finder for SaaS founders and agencies. It monitors buyer-intent conversations, scores opportunities, and drafts helpful replies that a human can approve.

## Current Build

This version is an advanced interactive MVP foundation with:

- Monitor creation and pause/resume controls
- Mock buyer-intent feed
- Lead scoring, risk labels, and statuses
- Client demo scan for tailoring a monitor and lead to a prospect
- Reply copilot draft and copy action
- Pipeline metrics and monetization plans
- Mock API routes at `/api/leads` and `/api/monitors`
- AI lead analysis route at `/api/ai/analyze-lead` with demo fallback
- Deployment health route at `/api/health`
- Advanced demo scan, report, digest, and CSV export APIs
- Environment template in `.env.example`
- Supabase schema draft in `docs/SUPABASE_SCHEMA.md`
- Product/deployment plan in `docs/PRODUCT_AND_DEPLOYMENT_PLAN.md`

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build

```bash
npm run build
```

## AI Setup

The app can deploy without AI credentials. In that mode, the reply copilot uses a deterministic demo fallback so clients can still try the workflow.

For real AI scoring and reply drafting, set these environment variables locally and in Vercel:

```bash
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-5.5
```

OpenAI API access may have free or low-tier limits depending on the account. Keep billing limits set in the OpenAI dashboard before showing the app to many users.

## API Preview

```bash
curl http://localhost:3000/api/leads
curl http://localhost:3000/api/monitors
curl http://localhost:3000/api/health
curl http://localhost:3000/api/reports/opportunity
curl http://localhost:3000/api/alerts/daily-digest
curl http://localhost:3000/api/exports/leads
```

Use the **AI draft** button in the reply copilot panel to call `/api/ai/analyze-lead`.
Use the **Generate demo scan** form to call `/api/demo-scans`.

## Advanced Phase Structure

- `src/lib/demo-scan.ts` builds prospect-specific demo scans.
- `src/lib/env.ts` centralizes integration readiness checks.
- `src/lib/text-utils.ts` keeps parsing and CSV escaping out of route handlers.
- `src/app/api/demo-scans` generates demo monitor, lead, and report payloads.
- `src/app/api/reports/opportunity` returns a client-ready opportunity report preview.
- `src/app/api/alerts/daily-digest` returns or queues a daily digest preview.
- `src/app/api/exports/leads` exports leads as CSV.

## Deploy To Vercel

From this folder:

```bash
vercel
vercel --prod
```

If importing from the parent `B2B Reddit Saas` folder, set Vercel root directory to `intent-scout`.

## Next Implementation Steps

1. Create a Supabase project and apply the schema draft.
2. Add authentication and default workspace creation.
3. Replace mock state with database-backed monitors and leads.
4. Add compliant Reddit ingestion.
5. Add AI lead scoring and reply generation.
6. Add Stripe billing and plan limits.
7. Add Resend email digests.
8. Add Slack alerts for Pro accounts.

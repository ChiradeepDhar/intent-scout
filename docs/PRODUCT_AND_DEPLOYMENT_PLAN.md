# IntentScout Product And Deployment Plan

IntentScout is a B2B Reddit lead finder for SaaS founders and agencies. The product watches Reddit for buyer-intent signals, scores each opportunity, and gives the user a helpful reply draft so they can join the conversation without sounding spammy.

## Positioning

Promise: Get warm Reddit leads for your SaaS every morning.

Primary customer: B2B SaaS founders doing founder-led sales.
Secondary customer: marketing agencies managing lead generation for multiple SaaS clients.

The product is not a generic social listening tool. It is a revenue workflow: find intent, score intent, draft a reply, track the outcome.

## MVP Scope

The first paid version should include:

1. Product profile: website, ICP, competitors, pain points, and excluded terms.
2. Monitors: tracked keywords, competitors, and subreddits.
3. Lead feed: matched Reddit opportunities with score, source, summary, and status.
4. AI scoring: buyer intent, relevance, urgency, and competition signal.
5. Reply copilot: suggested helpful reply and follow-up note.
6. Alerts: daily email digest and high-intent instant alert.
7. Billing: Stripe subscriptions for Starter, Pro, and Agency.
8. Compliance note: use official Reddit API access or approved data provider paths for commercial use.

## Revenue Generating Features

Starter, 29 USD per month:
- 5 monitors
- 100 leads per month
- Daily email digest
- Basic scoring
- 20 reply drafts per month

Pro, 79 USD per month:
- 25 monitors
- 1,000 leads per month
- Competitor complaint tracking
- AI reply copilot
- Slack alerts
- CSV export
- Content idea extraction

Agency, 199 USD per month:
- 100 monitors
- 5 client workspaces
- Team seats
- White-label reports
- Approval queue
- Webhooks and Zapier
- Client-ready monthly opportunity report

Expansion revenue:
- 19 USD one-time niche scan
- 49 USD competitor mention report
- 99 USD subreddit opportunity map
- 299 USD per month concierge lead research
- 499 USD per month agency white-label package

## Product Workflow

1. User enters product URL and target customer.
2. User adds competitors, keywords, and subreddits.
3. Background job fetches relevant public Reddit items through compliant access.
4. Classifier removes noise and scores buyer intent.
5. Top opportunities appear in the lead feed.
6. Reply copilot generates a helpful, low-promotion response.
7. User marks each lead as new, replied, converted, or dismissed.
8. Weekly reports show lead volume, reply rate, and conversion impact.

## Lead Scoring Model

Initial formula:

- Intent strength: 40 percent
- Product relevance: 25 percent
- Recency: 15 percent
- Thread activity: 10 percent
- Competitor mention: 10 percent

High-intent examples:
- What is the best Intercom alternative for a small SaaS?
- Apollo is getting expensive. Any recommendations?
- How do I automate support tickets from Slack?

Low-intent examples:
- Random keyword mention without a problem.
- Meme or general discussion.
- Locked or hostile thread.

## Technical Architecture

Recommended production stack:

- Next.js App Router for web app and API routes
- Supabase Postgres for users, monitors, leads, and statuses
- Supabase Auth or Clerk for authentication
- Stripe for billing
- OpenAI or Vercel AI Gateway for classification and reply drafting
- Resend for email digests
- Trigger.dev, Inngest, or Vercel Cron for scheduled scans
- Slack incoming webhooks for Pro alerts
- PostHog for product analytics

Important implementation rule: initialize external clients lazily inside getter functions so builds do not fail when env vars are absent.

## Suggested Database Tables

- users
- workspaces
- workspace_members
- product_profiles
- monitors
- monitor_keywords
- monitor_subreddits
- monitor_competitors
- reddit_items
- lead_matches
- lead_scores
- reply_drafts
- lead_status_events
- alert_deliveries
- subscriptions
- usage_counters

## Compliance And Risk

Reddit data access must be handled carefully. Before selling the automated product broadly, verify the commercial data access path through Reddit API terms or an approved provider. Do not build an autoposting bot. Keep the user in control of replies.

Product safeguards:
- Human-approved replies only
- Spam-risk warning
- Subreddit rules note
- No automated mass commenting
- Clear opt-out and data deletion path

## Launch Plan

Phase 1, concierge validation:
- Create a simple landing page.
- Sell a 29 USD report: 10 Reddit opportunities for your SaaS.
- Manually deliver reports for 5 to 10 customers.
- Track whether users reply and whether conversations start.

Phase 2, private beta:
- Invite 10 SaaS founders and 3 agencies.
- Ship dashboard, lead feed, reply drafts, and daily emails.
- Charge 29 to 79 USD per month.

Phase 3, public launch:
- Product Hunt
- Indie Hackers
- Hacker News Show HN
- LinkedIn founder posts
- SaaS founder newsletters
- Carefully written Reddit feedback posts where allowed

Phase 4, agency expansion:
- Client workspaces
- White-label reports
- Approval queue
- Webhooks and CRM export

## Deployment Plan

Local development:

```bash
npm install
npm run dev
```

Preview deployment on Vercel:

```bash
npm install -g vercel
vercel login
vercel
```

Production deployment:

```bash
vercel --prod
```

Recommended Vercel settings:
- Framework: Next.js
- Root directory: intent-scout if deploying from the parent folder, or project root if importing this folder directly
- Build command: npm run build
- Install command: npm install
- Output directory: leave default

Environment variables for production:

```bash
NEXT_PUBLIC_APP_URL=https://your-domain.com
DATABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.5
RESEND_API_KEY=
REDDIT_CLIENT_ID=
REDDIT_CLIENT_SECRET=
REDDIT_REDIRECT_URI=
SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=
```

CI/CD option:
- Connect GitHub to Vercel for automatic preview deployments on branches.
- Push to main for production after preview verification.
- Add a required build check before production promotion.

## Next Build Milestones

1. Replace mock data with Supabase tables.
2. Add auth and workspace creation.
3. Add monitor CRUD.
4. Add first compliant Reddit ingestion path.
5. Add AI classifier endpoint.
6. Add Stripe checkout and usage limits.
7. Add Resend daily digest.
8. Add Slack alerts.
9. Add agency workspaces.
10. Add launch landing page and public pricing page.

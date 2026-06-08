# Supabase Schema Draft

This schema is the production target for the current mock app. Apply only after creating a dedicated IntentScout Supabase project.

```sql
create extension if not exists pgcrypto;

create type lead_status as enum ('new', 'reply-ready', 'replied', 'watching', 'converted', 'dismissed');
create type lead_risk as enum ('low', 'medium', 'high');
create type monitor_frequency as enum ('instant', 'daily', 'weekly');

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan text not null default 'starter',
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null,
  role text not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.product_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  product_name text not null,
  website_url text,
  target_customer text not null,
  positioning text,
  created_at timestamptz not null default now()
);

create table public.monitors (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  keywords text[] not null default '{}',
  subreddits text[] not null default '{}',
  competitors text[] not null default '{}',
  excluded_terms text[] not null default '{}',
  frequency monitor_frequency not null default 'daily',
  active boolean not null default true,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reddit_items (
  id uuid primary key default gen_random_uuid(),
  reddit_fullname text unique not null,
  subreddit text not null,
  author text,
  title text not null,
  body text,
  permalink text not null,
  score integer not null default 0,
  comments_count integer not null default 0,
  posted_at timestamptz,
  fetched_at timestamptz not null default now()
);

create table public.lead_matches (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  monitor_id uuid not null references public.monitors(id) on delete cascade,
  reddit_item_id uuid not null references public.reddit_items(id) on delete cascade,
  intent_type text not null,
  lead_score integer not null check (lead_score between 0 and 100),
  risk lead_risk not null default 'medium',
  status lead_status not null default 'new',
  matched_terms text[] not null default '{}',
  summary text not null,
  estimated_value_cents integer not null default 0,
  created_at timestamptz not null default now(),
  unique (workspace_id, reddit_item_id)
);

create table public.reply_drafts (
  id uuid primary key default gen_random_uuid(),
  lead_match_id uuid not null references public.lead_matches(id) on delete cascade,
  reply_text text not null,
  follow_up_angle text,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  lead_match_id uuid references public.lead_matches(id) on delete set null,
  channel text not null,
  destination text not null,
  delivered_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

create table public.usage_counters (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  period_start date not null,
  leads_used integer not null default 0,
  reply_drafts_used integer not null default 0,
  primary key (workspace_id, period_start)
);

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.product_profiles enable row level security;
alter table public.monitors enable row level security;
alter table public.reddit_items enable row level security;
alter table public.lead_matches enable row level security;
alter table public.reply_drafts enable row level security;
alter table public.alert_deliveries enable row level security;
alter table public.usage_counters enable row level security;
```

## RLS Policy Direction

- Users can read workspaces where they have a `workspace_members` row.
- Users can mutate monitors, profiles, leads, and reply drafts only inside their workspaces.
- `reddit_items` can be read only through joined lead matches for a user's workspace.
- Ingestion jobs should use the service role key from server-only code.

## First Migration Order

1. Create types and tables.
2. Add workspace membership RLS policies.
3. Add workspace-scoped CRUD policies.
4. Seed one workspace and sample monitor for local testing.
5. Add indexes on `workspace_id`, `monitor_id`, `lead_score`, `status`, and `posted_at`.
```

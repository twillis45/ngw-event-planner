-- 045 — knowledge_sources: the registered grounding sources, stored so they can be re-checked
-- (owner ruling 12/10/2026: real sources live in the BACKEND with stable ids; the cron stays OFF).
--
-- WHAT THIS IS. One row per source id the playbooks already cite (e.g.
-- 'golfthehighsierra-group-golf-2026'). The code registries stay the authoring surface;
-- scripts/seedKnowledgeSources.mjs copies them here, and scripts/checkKnowledgeSources.mjs
-- RECORDS what a re-fetch saw (http status, content hash, ok / changed / dead).
--
-- WHAT THIS IS NOT. It does not decide anything. Freshness stays a warning system
-- (src/lib/knowledge/sourceFreshness.js): nothing here invalidates a source, edits a playbook,
-- or withdraws grounding. A 'dead' or 'changed' row is a note for a human, not a verdict.
--
-- `axis` is the registry label exactly as groundingSourceCatalog() reports it ('Cost',
-- 'Quantity', 'Timing', 'Cultural / religious', ...), because the re-check horizons are keyed on it.
-- Fields a registry entry does not carry are NULL, never filled in.
--
-- PRIVILEGES: same shape as 018 and 019 — RLS enabled, no policy for anon or authenticated, and
-- every default grant taken back, so PostgREST serves browsers nothing. The server (service_role
-- key, or the table-owning role) is the only reader and writer. Nothing client-side touches it.
-- Idempotent: safe to re-apply.

create table if not exists public.knowledge_sources (
  source_id        text        primary key,
  axis             text        not null,
  title            text,
  publisher        text,
  url              text,
  tier             text,
  claim            text,
  fetched          date,
  last_verified    date,
  steward          text        not null default 'unassigned',
  next_check_due   date,
  check_status     text        not null default 'unchecked'
                   check (check_status in ('ok', 'changed', 'dead', 'unchecked')),
  last_check_at    timestamptz,
  last_http_status integer,
  content_hash     text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

drop trigger if exists knowledge_sources_updated_at on public.knowledge_sources;
create trigger knowledge_sources_updated_at before update on public.knowledge_sources
  for each row execute procedure public.set_updated_at();

create index if not exists knowledge_sources_next_check_due_idx on public.knowledge_sources(next_check_due);
create index if not exists knowledge_sources_axis_idx on public.knowledge_sources(axis);

alter table public.knowledge_sources enable row level security;

-- No policies on purpose (see 018). Take back what Supabase's default privileges granted.
revoke all on public.knowledge_sources from public, anon, authenticated;
grant select, insert, update, delete on public.knowledge_sources to service_role;

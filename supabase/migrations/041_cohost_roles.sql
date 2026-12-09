-- ─── 041: What a co-host may change (concept C14, owner 12/8/2026) ───────────
-- Canonical, integration-watched migration (see this folder's README).
--
-- WHY THIS EXISTS
--   026 gave a co-host SELECT and UPDATE on the whole event row: every part of
--   the plan, money included. The owner asked for the host to decide, per
--   co-host, four things (concept C14):
--     · can_money        — mark money as paid (budget, payments, deposits)
--     · can_message      — message guests (enforced by the FastAPI service,
--                           routers/communication — not a plan field)
--     · can_run_of_show  — change The Day's schedule and the trip's days
--     · can_hand_off     — hand parts to others (each step's owner)
--   Three live in the plan, so the DATABASE enforces them: a trigger compares
--   a print of the guarded fields before and after an update by a co-host and
--   refuses the update when a part they may not change has changed. The
--   client (src/lib/cohostRoles.js) carries the same three prints so it can
--   tell the co-host before an edit; the database is the rule.
--
-- DEFAULTS
--   A NEW co-host: money and hand-offs stay with the host; messaging and the
--   run of show are shared (the concept's defaults).
--   A co-host who existed before this migration keeps what they could already
--   do: everything in the plan, and no messaging (they had none) — so nobody
--   loses access by a deploy.
--
-- WHO WRITES WHAT
--   · The four columns are written only by the FastAPI service (service role),
--     on the host's request (routers/cohosts PATCH). 026's grants stand: a
--     signed-in user reads only their own rows and writes none.
--   · The host and every other studio member are never checked: the trigger
--     runs its comparisons only for a caller who is NOT a member of the event's
--     studio and IS its co-host. The service role (no auth.uid()) is exempt.
--
-- Idempotent: add-column-if-not-exists, create-or-replace, drop-trigger-if-exists.

alter table public.event_cohosts add column if not exists can_money       boolean;
alter table public.event_cohosts add column if not exists can_message     boolean;
alter table public.event_cohosts add column if not exists can_run_of_show boolean;
alter table public.event_cohosts add column if not exists can_hand_off    boolean;

-- Existing co-hosts keep today's reach (null = not yet set by this migration).
update public.event_cohosts set can_money = true       where can_money is null;
update public.event_cohosts set can_message = false    where can_message is null;
update public.event_cohosts set can_run_of_show = true where can_run_of_show is null;
update public.event_cohosts set can_hand_off = true    where can_hand_off is null;

-- New co-hosts get the concept's defaults.
alter table public.event_cohosts alter column can_money       set default false;
alter table public.event_cohosts alter column can_message     set default true;
alter table public.event_cohosts alter column can_run_of_show set default true;
alter table public.event_cohosts alter column can_hand_off    set default false;
alter table public.event_cohosts alter column can_money       set not null;
alter table public.event_cohosts alter column can_message     set not null;
alter table public.event_cohosts alter column can_run_of_show set not null;
alter table public.event_cohosts alter column can_hand_off    set not null;

-- ── The three prints (mirrored in src/lib/cohostRoles.js) ────────────────────
create or replace function public.event_money_print(d jsonb)
returns jsonb language sql immutable
set search_path = pg_catalog, public, pg_temp
as $$
  select jsonb_build_object(
    'totalBudget',  coalesce(d->'totalBudget', 'null'::jsonb),
    'budget',       coalesce(d->'budget', 'null'::jsonb),
    'costSplit',    coalesce(d->'costSplit', 'null'::jsonb),
    'foodReceipts', coalesce(d->'foodReceipts', 'null'::jsonb),
    'vendors', case when jsonb_typeof(d->'vendors') = 'array' then (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', v->'id', 'cost', v->'cost', 'depositAmt', v->'depositAmt',
               'depositPaid', v->'depositPaid', 'balancePaid', v->'balancePaid',
               'payDueDate', v->'payDueDate', 'paymentNote', v->'paymentNote', 'payVia', v->'payVia')
             order by o), '[]'::jsonb)
      from jsonb_array_elements(d->'vendors') with ordinality as t(v, o))
    else 'null'::jsonb end);
$$;

create or replace function public.event_run_of_show_print(d jsonb)
returns jsonb language sql immutable
set search_path = pg_catalog, public, pg_temp
as $$
  select jsonb_build_object('ros', coalesce(d->'ros', 'null'::jsonb), 'itinerary', coalesce(d->'itinerary', 'null'::jsonb));
$$;

create or replace function public.event_owners_print(d jsonb)
returns jsonb language sql immutable
set search_path = pg_catalog, public, pg_temp
as $$
  select case when jsonb_typeof(d->'timeline') = 'array' then (
    select coalesce(jsonb_agg(jsonb_build_object('id', r->'id', 'owner', coalesce(nullif(r->>'owner', ''), '')) order by o), '[]'::jsonb)
    from jsonb_array_elements(d->'timeline') with ordinality as t(r, o))
  else 'null'::jsonb end;
$$;

revoke all on function public.event_money_print(jsonb) from public, anon;
revoke all on function public.event_run_of_show_print(jsonb) from public, anon;
revoke all on function public.event_owners_print(jsonb) from public, anon;
grant execute on function public.event_money_print(jsonb) to authenticated;
grant execute on function public.event_run_of_show_print(jsonb) to authenticated;
grant execute on function public.event_owners_print(jsonb) to authenticated;

-- ── The rule ─────────────────────────────────────────────────────────────────
create or replace function public.events_cohost_roles()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  r public.event_cohosts%rowtype;
begin
  if auth.uid() is null then return new; end if;                       -- the service role
  if public.is_studio_member(old.studio_id) then return new; end if;   -- the host's own studio
  select * into r from public.event_cohosts c
   where c.event_id = old.id and c.user_id = auth.uid() and c.accepted_at is not null
   limit 1;
  if not found then return new; end if;                                -- RLS already decided
  if not r.can_money and public.event_money_print(new.data) is distinct from public.event_money_print(old.data) then
    raise exception 'cohost_not_allowed:money' using errcode = '42501';
  end if;
  if not r.can_run_of_show and public.event_run_of_show_print(new.data) is distinct from public.event_run_of_show_print(old.data) then
    raise exception 'cohost_not_allowed:run_of_show' using errcode = '42501';
  end if;
  if not r.can_hand_off and public.event_owners_print(new.data) is distinct from public.event_owners_print(old.data) then
    raise exception 'cohost_not_allowed:hand_off' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.events_cohost_roles() from public, anon, authenticated;

drop trigger if exists events_cohost_roles on public.events;
create trigger events_cohost_roles before update on public.events
  for each row execute function public.events_cohost_roles();

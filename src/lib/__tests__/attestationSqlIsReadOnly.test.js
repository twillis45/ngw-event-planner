// ─── THE PRODUCTION ATTESTATION SQL IS READ-ONLY, AND COVERS WHAT IT CLAIMS ──
//
// docs/attestation/PRODUCTION_ATTESTATION.sql is pasted by the owner into the
// Supabase SQL editor on PRODUCTION, which runs as a role that can do anything.
// So two things must hold before he ever pastes it:
//   1. it cannot change anything — one SELECT, no write or DDL keyword, no
//      dollar-quoted block, no second statement hidden in a string;
//   2. it names every table the RLS gate knows about and every SECURITY
//      DEFINER the definer audit knows about, with the same expectations —
//      so a new table or function cannot reach production unattested.
const fs = require('fs');
const path = require('path');
const { auditDefiners, migrationSources } = require('../../../scripts/check-security-definers');

const ROOT = path.resolve(__dirname, '../../..');
const FILE = 'docs/attestation/PRODUCTION_ATTESTATION.sql';
const raw = fs.readFileSync(path.join(ROOT, FILE), 'utf8');

const stripComments = (sql) => sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const LITERAL = /'(?:''|[^'])*'/g;
const sql = stripComments(raw);
const code = sql.replace(LITERAL, "''");             // keywords outside string literals
const literals = sql.match(LITERAL) || [];

// The same sources and regex as everyPublicTableHasRls.test.js (not exported:
// requiring a test file would re-register its tests here).
const TABLE_SOURCES = ['supabase/migrations', 'backend/migrations', 'src/lib/knowledge/kaw1-migration.sql'];
const CREATE = /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?([a-z_][a-z0-9_]*)/gi;
const tablesFrom = (rel) => {
  const target = path.join(ROOT, rel);
  const files = rel.endsWith('.sql') ? [target]
    : fs.readdirSync(target).filter((f) => f.endsWith('.sql')).map((f) => path.join(target, f));
  return files.flatMap((f) => [...stripComments(fs.readFileSync(f, 'utf8')).matchAll(CREATE)].map((m) => m[1]));
};
const knownTables = [...new Set(TABLE_SOURCES.flatMap(tablesFrom))].sort();

describe('read-only', () => {
  test('it is exactly one statement', () => {
    expect(code.split(';').filter((s) => s.trim())).toHaveLength(1);
    expect(code.trim().endsWith(';')).toBe(true);
  });

  test('no dollar-quoted body (the only way to smuggle a DO block or function)', () => {
    expect(code).not.toMatch(/\$[a-z_]*\$/i);
  });

  test('no write, DDL, privilege, or session keyword outside comments', () => {
    const banned = /\b(insert|update|delete|merge|drop|alter|grant|revoke|create|truncate|copy|do|set|reset|call|execute|prepare|lock|vacuum|analyze|cluster|reindex|refresh|comment|notify|listen|security)\b/gi;
    expect(code.match(banned) || []).toEqual([]);
  });

  test('no side-effecting function is called', () => {
    const banned = /\b(dblink\w*|set_config|nextval|setval|lo_\w+|pg_read_\w+|pg_ls_dir|pg_terminate_backend|pg_cancel_backend|pg_reload_conf|pg_rotate_logfile|pg_advisory\w*|pg_notify|txid_current|pg_switch_wal)\b/gi;
    expect(code.match(banned) || []).toEqual([]);
  });

  test('no string literal holds a statement (dynamic SQL stays a lone SELECT)', () => {
    const shaped = /;|\b(insert\s+into|update\s+\S+\s+set|delete\s+from|drop\s+\w|alter\s+\w|grant\s+\w|revoke\s+\w|create\s+\w|truncate\b|copy\s+\w|do\s+\$|set\s+role|set\s+session)/i;
    expect(literals.filter((l) => shaped.test(l))).toEqual([]);
    const dynamic = [...sql.matchAll(/query_to_xml\s*\(\s*('(?:''|[^'])*')/gi)].map((m) => m[1]);
    expect(dynamic.length).toBeGreaterThan(0);
    for (const q of dynamic) expect(q).toMatch(/^'\s*select\b/i);
  });
});

describe('coverage', () => {
  // Stage 9 W4(a), 12/2/2026: every migration from 032 on has at least one
  // row of its own, so a migration cannot reach production unattested.
  test('every migration from 032 on has its own attestation row', () => {
    const versions = fs.readdirSync(path.join(ROOT, 'supabase/migrations'))
      .map((f) => (f.match(/^(\d{3})_.*\.sql$/) || [])[1]).filter((v) => v && Number(v) >= 32).sort();
    expect(versions.length).toBeGreaterThanOrEqual(8);
    expect(versions.filter((v) => !new RegExp(`\\('${v}',\\s*'`).test(sql))).toEqual([]);
  });

  test('the table scan found tables (a regex that matches nothing passes vacuously)', () => {
    expect(knownTables.length).toBeGreaterThan(30);
  });

  test('every table the RLS gate knows about is attested', () => {
    expect(knownTables.filter((t) => !sql.includes(`'${t}'`))).toEqual([]);
  });

  test('every SECURITY DEFINER the audit knows about is attested with the same caller', () => {
    const { functions } = auditDefiners(migrationSources(ROOT));
    expect(functions.length).toBeGreaterThanOrEqual(8);
    const rows = new Map([...sql.matchAll(/\('([a-z_]+\([a-z, ]*\))',\s*(true|false)\)/g)].map((m) => [m[1], m[2] === 'true']));
    const want = new Map(functions.map((f) => [f.key, f.grants.has('authenticated')]));
    expect(Object.fromEntries(rows)).toEqual(Object.fromEntries(want));
  });

  test('it names the RSVP boundary, the 017–021 evidence, and the migration record', () => {
    for (const name of [
      "to_regprocedure('public.purge_old_rsvp_submissions(integer)')",
      "'rsvp_anon_insert'", "'public.event_passes'", "'public.pass_payment_blocks'",
      "'studio_members_auth_user_fk'", "'studios_auth_creator_fk'", "'cleanup_deleted_account'",
      "to_regclass('supabase_migrations.schema_migrations')", 'current_database()', 'now()',
    ]) expect(sql).toContain(name);
  });

  // 023 (helper links, 11/15/2026) replaced cleanup_deleted_account() to purge
  // its two tables. A function that exists is not a function that deletes
  // them, so the pack reads the body and the migration record reaches 023.
  test('it proves account deletion covers the helper tables, and expects 023 recorded', () => {
    for (const name of [
      "to_regprocedure('public.cleanup_deleted_account()')",
      "'%helper_links%'", "'%helper_confirmations%'",
    ]) expect(sql).toContain(name);
  });

  // 024 (guest questions + invite opens, 11/16/2026): five server-only
  // tables, the deletion body names all five, and the retention purge is a
  // SECURITY DEFINER that no browser role may run (the S9-1 lesson). The
  // record now reaches 024.
  test('it proves the guest-question and invite-open tables, their deletion, and a server-only purge, and expects 024 recorded', () => {
    for (const name of [
      "'guest_threads'", "'guest_messages'", "'invite_opens'", "'invite_open_days'", "'invite_open_devices'",
      "'%guest_threads%'", "'%guest_messages%'", "'%invite_opens%'", "'%invite_open_days%'", "'%invite_open_devices%'",
      "'purge_old_guest_activity(integer)'",
      "to_regprocedure('public.purge_old_guest_activity(integer)')",
    ]) expect(sql).toContain(name);
  });

  // 025 (guest photos, 11/16/2026): a server-only table, the deletion body
  // names it, the purge lister is a SECURITY DEFINER no browser role may run,
  // and the bucket is private with no storage policy naming it. The record
  // now reaches 025 (024, guest questions, is expected recorded first).
  test('it proves the guest photo table, its deletion, a server-only purge and a policy-free private bucket, and expects 025 recorded', () => {
    for (const name of [
      "'guest_photos'", "'%guest_photos%'",
      "to_regprocedure('public.guest_photos_due_for_purge(integer)')",
      "b.id = 'guest-photos' and not b.public", "'%guest-photos%'",
    ]) expect(sql).toContain(name);
  });

  // 026 (per-event co-hosts, 11/16/2026): the table, its cascades, a browser
  // that can only read its own rows, the two co-host rules on events, the
  // definer that answers "is this person a co-host here", and the trigger
  // that stops anyone outside a studio moving its event. The record now
  // reaches 026.
  test('it proves the co-host table, its read-only browser access, the event rules and the studio lock', () => {
    for (const name of [
      "'event_cohosts'", "'event_cohosts: own rows'", "'events: cohost select'", "'events: cohost update'",
      "'is_event_cohost(text)'", "'events_studio_locked()'", "t.tgname = 'events_studio_locked'",
      "has_table_privilege('authenticated', 'public.event_cohosts', 'insert')",
    ]) expect(sql).toContain(name);
  });

  // 027 (announcements, 11/16/2026): server-only, gone with its event.
  test('it proves the announcements table is server-only and cascades', () => {
    for (const name of [
      "'event_announcements'", "to_regclass('public.event_announcements')", "confdeltype = 'c') = 1",
      "has_table_privilege(r.rolname, 'public.event_announcements', p)",
    ]) expect(sql).toContain(name);
  });

  // 028 (owner, 11/16/2026, "drop them with the event"): deleting an event
  // removes its guest questions, guest emails and invite opens at once. The
  // pack proves the trigger is enabled, its definer is closed to the browser,
  // and nothing is left from a deleted event. The record now reaches 028.
  test('it proves a deleted event takes its guest activity with it, and expects 028 recorded', () => {
    for (const name of [
      "t.tgname = 'events_drop_guest_activity'", "'events_drop_guest_activity()'",
      "to_regprocedure('public.events_drop_guest_activity()')",
      'generate_series(1, 28)',
    ]) expect(sql).toContain(name);
  });

  // 025's consent switches (board 11/16/2026, option C): a database without
  // them would 500 every upload, so the pack proves both columns exist.
  test('it proves the two consent columns on guest_photos', () => {
    for (const name of ["'uploader_private'", "'share_blocked'"]) expect(sql).toContain(name);
  });
});

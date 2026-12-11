// ─── knowledge_sources: the seed covers the registries, the check only records ──
//
// The load-bearing tests: every id the playbooks can cite is seeded exactly once and none is
// invented; the check script is a dry run unless --apply is spelled out; and a check can only
// ever write the five fields that record what it saw.
import fs from 'fs';
import path from 'path';
import { groundingSourceCatalog } from './groundingSources';
import { HORIZONS } from './sourceFreshness';
import {
  buildSeedRows, seedSql, SEED_COLUMNS, parseCheckArgs, parseSeedArgs,
  classifyCheck, nextCheckDue, isDue, checkRow, runChecks, addDays, CHECK_STATUSES,
} from './knowledgeSourcesTable';

const catalogIds = () => groundingSourceCatalog().flatMap((g) => g.sources.map((s) => s.id));

describe('seed rows cover the registries', () => {
  const seed = buildSeedRows();

  test('every id in groundingSourceCatalog() is seeded exactly once', () => {
    const want = catalogIds();
    expect(want.length).toBeGreaterThan(400);                 // a vacuous catalog proves nothing
    const got = seed.rows.map((r) => r.source_id);
    expect(new Set(got).size).toBe(got.length);               // no id twice
    expect([...got].sort()).toEqual([...new Set(want)].sort()); // every id, and nothing else
  });

  test('no id is invented: every seeded id resolves in the catalog', () => {
    const known = new Set(catalogIds());
    expect(seed.rows.filter((r) => !known.has(r.source_id))).toEqual([]);
  });

  test('the per-axis counts add up to the total and match the catalog', () => {
    const sum = Object.values(seed.byAxis).reduce((a, b) => a + b, 0);
    expect(sum).toBe(seed.total);
    for (const g of groundingSourceCatalog()) expect(seed.byAxis[g.axis]).toBe(g.sources.length);
  });

  test('a field a registry entry lacks is NULL, never filled in', () => {
    // 22 entries carry no url today; the id must never stand in for a url or a title.
    for (const r of seed.rows) {
      if (r.url != null) expect(r.url).toMatch(/^https?:\/\//);
      if (r.title != null) expect(r.title).not.toBe(r.source_id);
      if (r.fetched != null) expect(r.fetched).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(seed.missing.url).toBe(seed.rows.filter((r) => r.url == null).length);
    expect(seed.rows.every((r) => typeof r.steward === 'string' && r.steward)).toBe(true);
  });

  test("steward is 'unassigned' when the registry names none", () => {
    expect(seed.rows.filter((r) => r.steward === 'unassigned').length).toBe(seed.missing.steward_unassigned);
  });
});

describe('seed SQL', () => {
  const rows = [
    { source_id: "it's-a-test", axis: 'Cost', title: null, publisher: null, url: 'https://example.test/a', tier: null, claim: "quote ' here", fetched: '2026-11-01', last_verified: null, steward: 'unassigned' },
  ];
  const sql = seedSql(rows);

  test('is an idempotent upsert on source_id', () => {
    expect(sql).toMatch(/insert into public\.knowledge_sources/);
    expect(sql).toMatch(/on conflict \(source_id\) do update set/);
  });

  test('escapes quotes and writes NULL as null', () => {
    expect(sql).toContain("'it''s-a-test'");
    expect(sql).toContain("'quote '' here'");
    expect(sql).toMatch(/null, null, 'https:\/\/example\.test\/a'/);
  });

  test('never overwrites check state on conflict', () => {
    const update = sql.split('do update set')[1];
    for (const col of ['check_status', 'last_check_at', 'last_http_status', 'content_hash', 'next_check_due']) {
      expect(update).not.toContain(col);
    }
    expect(update).toMatch(/last_verified = coalesce\(/);
  });

  test('one VALUES tuple per seeded row', () => {
    const all = seedSql(buildSeedRows().rows);
    expect((all.match(/^ {2}\('/gm) || []).length).toBe(buildSeedRows().total);
    expect(SEED_COLUMNS).toContain('source_id');
  });

  test('--dry-run is parsed; without it the seed script emits SQL', () => {
    expect(parseSeedArgs(['--dry-run']).dryRun).toBe(true);
    expect(parseSeedArgs([]).dryRun).toBe(false);
  });
});

describe('the check script defaults to dry-run', () => {
  test('no flags: dry run, nothing applied', () => {
    expect(parseCheckArgs([])).toMatchObject({ apply: false, dryRun: true });
  });
  test('only an explicit --apply writes', () => {
    expect(parseCheckArgs(['--apply'])).toMatchObject({ apply: true, dryRun: false });
  });
  test('--dry-run beats --apply when both are given', () => {
    expect(parseCheckArgs(['--apply', '--dry-run'])).toMatchObject({ apply: false, dryRun: true });
  });
  test('unknown flags and a bare --limit never turn on writes', () => {
    expect(parseCheckArgs(['--limit', '5', '--yes', '--force']).apply).toBe(false);
  });
  test('runChecks does not call write() unless apply is true', async () => {
    const write = jest.fn();
    const rows = [{ source_id: 'a', axis: 'Cost', url: 'https://example.test/a', content_hash: null }];
    const deps = { fetchImpl: async () => ({ status: 200 }), hash: async () => 'h1', today: '2026-12-10', now: '2026-12-10T00:00:00Z', write };
    await runChecks(rows, { ...deps, apply: false });
    await runChecks(rows, deps); // apply omitted
    expect(write).not.toHaveBeenCalled();
    await runChecks(rows, { ...deps, apply: true });
    expect(write).toHaveBeenCalledTimes(1);
  });
});

describe('check classification with a stubbed fetch', () => {
  const today = '2026-12-10'; const now = '2026-12-10T12:00:00Z';
  const run = (row, fetchImpl, hash = async () => 'NEW') =>
    checkRow({ source_id: 'x', axis: 'Cost', url: 'https://example.test/x', content_hash: null, ...row }, { fetchImpl, hash, today, now });

  test('404 and 410 are dead', async () => {
    for (const status of [404, 410]) {
      const r = await run({}, async () => ({ status }));
      expect(r.patch.check_status).toBe('dead');
      expect(r.patch.last_http_status).toBe(status);
    }
  });

  test('a network failure is dead, with no http status', async () => {
    const r = await run({}, async () => { throw new Error('ENOTFOUND'); });
    expect(r.patch.check_status).toBe('dead');
    expect(r.patch.last_http_status).toBeNull();
  });

  test('a changed hash is changed, and the stored baseline is kept', async () => {
    const r = await run({ content_hash: 'OLD' }, async () => ({ status: 200 }));
    expect(r.patch.check_status).toBe('changed');
    expect(r.patch).not.toHaveProperty('content_hash');
  });

  test('an unchanged hash is ok', async () => {
    const r = await run({ content_hash: 'NEW' }, async () => ({ status: 200 }));
    expect(r.patch.check_status).toBe('ok');
  });

  test('a first read is ok and records the hash as the baseline', async () => {
    const r = await run({ content_hash: null }, async () => ({ status: 200 }));
    expect(r.patch).toMatchObject({ check_status: 'ok', content_hash: 'NEW', last_http_status: 200 });
  });

  test('a blocked or erroring page (403, 429, 503) is unchecked, not dead', async () => {
    for (const status of [403, 429, 503]) {
      const r = await run({}, async () => ({ status }));
      expect(r.patch.check_status).toBe('unchecked');
      expect(r.patch.last_http_status).toBe(status);
    }
  });

  test('the classifier only ever returns a status the table allows', () => {
    for (const s of [200, 301, 403, 404, 410, 500, null]) {
      expect(CHECK_STATUSES).toContain(classifyCheck({ status: s, hash: 'a' }, 'b'));
    }
  });
});

describe('the check only records', () => {
  const today = '2026-12-10';

  test('a patch carries only the recording fields, never a url, claim, date or tier', async () => {
    const row = { source_id: 'x', axis: 'Cost', url: 'https://example.test/x', content_hash: null };
    const r = await checkRow(row, { fetchImpl: async () => ({ status: 200 }), hash: async () => 'h', today, now: 'n' });
    const allowed = ['check_status', 'last_check_at', 'last_http_status', 'next_check_due', 'content_hash'];
    expect(Object.keys(r.patch).filter((k) => !allowed.includes(k))).toEqual([]);
  });

  test('next_check_due uses the aging horizons imported from sourceFreshness', () => {
    expect(nextCheckDue('Cost', today)).toBe(addDays(today, HORIZONS.volatile.aging));
    expect(nextCheckDue('Quantity', today)).toBe(addDays(today, HORIZONS.volatile.aging));
    expect(nextCheckDue('Food safety', today)).toBe(addDays(today, HORIZONS.standard.aging));
    expect(nextCheckDue('Cost', '2026-12-10')).toBe('2027-02-08');
  });

  test('the module does not copy the horizon numbers', () => {
    const src = fs.readFileSync(path.join(__dirname, 'knowledgeSourcesTable.js'), 'utf8')
      .replace(/\/\/[^\n]*/g, '');
    expect(src).not.toMatch(/\b(60|90|270|365)\b/);
  });

  test('due means no date yet, or the date has arrived; a row with no url is never due', () => {
    expect(isDue({ url: 'https://e.test', next_check_due: null }, today)).toBe(true);
    expect(isDue({ url: 'https://e.test', next_check_due: '2026-12-10' }, today)).toBe(true);
    expect(isDue({ url: 'https://e.test', next_check_due: '2026-12-11' }, today)).toBe(false);
    expect(isDue({ url: null, next_check_due: null }, today)).toBe(false);
  });

  test('runChecks checks only due rows and counts each outcome', async () => {
    const rows = [
      { source_id: 'ok1', axis: 'Cost', url: 'https://e.test/1', next_check_due: null, content_hash: 'H' },
      { source_id: 'gone', axis: 'Cost', url: 'https://e.test/2', next_check_due: '2026-01-01', content_hash: null },
      { source_id: 'later', axis: 'Cost', url: 'https://e.test/3', next_check_due: '2027-01-01', content_hash: null },
      { source_id: 'nourl', axis: 'Cost', url: null, next_check_due: null, content_hash: null },
    ];
    const fetchImpl = async (u) => (u.endsWith('/2') ? { status: 404 } : { status: 200 });
    const { counts, results } = await runChecks(rows, { fetchImpl, hash: async () => 'H', today, now: 'n' });
    expect(results.map((r) => r.source_id)).toEqual(['ok1', 'gone']);
    expect(counts).toMatchObject({ checked: 2, ok: 1, dead: 1, changed: 0, skippedNotDue: 2 });
  });
});

describe('the table and the scripts exist and stay un-scheduled', () => {
  const ROOT = path.resolve(__dirname, '../../..');
  const migration = fs.readFileSync(path.join(ROOT, 'supabase/migrations/045_knowledge_sources.sql'), 'utf8')
    .replace(/--[^\n]*/g, '');

  test('the migration is server-only: RLS on, no policy, browser roles revoked', () => {
    expect(migration).toMatch(/enable row level security/i);
    expect(migration).not.toMatch(/create\s+policy/i);
    expect(migration).toMatch(/revoke all on public\.knowledge_sources from public, anon, authenticated/i);
    expect(migration).not.toMatch(/grant[^;]*\b(anon|authenticated)\b/i);
  });

  test('the migration is idempotent', () => {
    expect(migration).toMatch(/create table if not exists public\.knowledge_sources/i);
    expect(migration).toMatch(/create index if not exists/i);
    expect(migration).toMatch(/drop trigger if exists/i);
  });

  test('no workflow or render.yaml mentions the check or seed script', () => {
    const wfDir = path.join(ROOT, '.github/workflows');
    const files = (fs.existsSync(wfDir) ? fs.readdirSync(wfDir).map((f) => path.join(wfDir, f)) : [])
      .concat(fs.existsSync(path.join(ROOT, 'render.yaml')) ? [path.join(ROOT, 'render.yaml')] : []);
    for (const f of files) {
      expect([f, /(check|seed)KnowledgeSources/.test(fs.readFileSync(f, 'utf8'))]).toEqual([f, false]);
    }
  });
});

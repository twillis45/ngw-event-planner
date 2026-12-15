// ─── EVERY E2E PORT COMES FROM ITS ENV VAR, WITH ONE DEFAULT (12/14/2026) ────
// Several agents can only run Playwright at once if each run can move ALL its
// ports by one offset (hostv2/scripts/pwslot.sh). The old advice "never remap
// ports" existed because the config hardcoded 5233..5288 while specs read
// PW_*_PORT: change one side and every test dies with ERR_CONNECTION_REFUSED,
// which reads as a product failure. This guard closes that trap from both ends:
//   1. a port literal in the e2e tree or the Playwright configs is allowed only
//      as the default of its own env var (PW_SYNCTEST_PORT || 5244);
//   2. with every env var moved, the resolved config moves too (baseURL, each
//      webServer url and --port), and with none set it keeps today's numbers.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORTS = {
  PW_BASE_PORT: 5233, PW_SYNCTEST_PORT: 5244, PW_GOLD07_PORT: 5255,
  PW_PASSGATE_PORT: 5266, PW_RSVPSYNC_PORT: 5277, PW_PASSSIGNIN_PORT: 5288,
};
const LITERAL = /\b(5233|5244|5255|5266|5277|5288)\b/g;

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
const files = [
  ...walk(path.join(root, 'e2e')).filter((f) => f.endsWith('.mjs')),
  ...readdirSync(root).filter((f) => /^playwright.*\.config\.mjs$/.test(f)).map((f) => path.join(root, f)),
];

// The only shape a literal may take: its own env var, falling back to itself.
const allowed = (line, n) => Object.entries(PORTS).some(([env, d]) =>
  d === Number(n) && new RegExp(`process\\.env\\.${env}\\s*\\|\\|\\s*${n}\\b`).test(line));

describe('port literals', () => {
  it('appear only as the default of their own PW_*_PORT variable', () => {
    const traps = [];
    for (const f of files) {
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '').trim();   // a comment naming a port is documentation
        if (!code || code.startsWith('*')) return;
        for (const m of code.matchAll(LITERAL)) {
          if (!allowed(code, m[1])) traps.push(`${path.relative(root, f)}:${i + 1}  ${code.slice(0, 110)}`);
        }
      });
    }
    expect(traps).toEqual([]);
  });
});

describe('the resolved config', () => {
  const resolve = (env) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    const c = (await import(${JSON.stringify(path.join(root, 'playwright.config.mjs'))})).default;
    console.log(JSON.stringify({ baseURL: c.use.baseURL, servers: c.webServer.map((s) => ({ url: s.url, port: s.command.match(/--port (\\d+)/)[1] })) }));
  `], { cwd: root, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' }));

  it('keeps today\'s numbers when nothing is set', () => {
    const r = resolve({});
    expect(r.servers.map((s) => Number(s.port))).toEqual([5233, 5244, 5266, 5255, 5277, 5288]);
    expect(r.baseURL).toContain(':5233/');
    r.servers.forEach((s) => expect(s.url).toContain(`:${s.port}/`));
  });

  it('moves baseURL and every server together when the variables are set', () => {
    const env = Object.fromEntries(Object.entries(PORTS).map(([k, v]) => [k, String(v + 300)]));
    const r = resolve(env);
    expect(r.servers.map((s) => Number(s.port))).toEqual([5533, 5544, 5566, 5555, 5577, 5588]);
    expect(r.baseURL).toContain(':5533/');
    r.servers.forEach((s) => expect(s.url).toContain(`:${s.port}/`));
  });
});

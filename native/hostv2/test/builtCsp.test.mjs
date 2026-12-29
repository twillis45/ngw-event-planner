// The BUILT native index.html must let the bundle call its own hosts (TestFlight
// builds 4-8: the policy named the web env's hosts, so sign-in said "Load failed").
// Builds for real, into a temp folder (never www/), with made-up hosts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const native = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('the built policy allows every configured host the bundle calls, and no web-only one', (t) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ngw-native-csp-'));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('REACT_APP_')));
  const built = spawnSync(process.execPath, ['../../hostv2/node_modules/vite/bin/vite.js', 'build',
    '--config', 'vite.config.mjs', '--outDir', out, '--emptyOutDir'], { cwd: native, encoding: 'utf8', env: {
    ...env,
    // What a web deployment would use: the app must not call or allow these.
    REACT_APP_API_BASE_URL: 'https://api.web-only.test',
    REACT_APP_SUPABASE_URL: 'https://db.web-only.test',
    REACT_APP_NATIVE_API_BASE_URL: 'https://api.native.test',
    REACT_APP_NATIVE_SUPABASE_URL: 'https://db.native.test',
    REACT_APP_NATIVE_SUPABASE_ANON_KEY: 'made-up',
    REACT_APP_SENTRY_DSN: 'https://made-up@errors.native.test/1',
  } });
  assert.equal(built.status, 0, built.stderr);

  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  const policies = [...html.matchAll(/http-equiv="Content-Security-Policy" content="([^"]*)"/g)];
  assert.equal(policies.length, 1);
  const allowed = policies[0][1].split('; ').find((d) => d.startsWith('connect-src ')).split(' ').slice(1);
  const js = fs.readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(out, f), 'utf8')).join('\n');

  for (const host of ['api.native.test', 'db.native.test', 'errors.native.test']) {
    assert.ok(js.includes(host), `the bundle should call ${host}`);
    assert.ok(allowed.includes(`https://${host}`), `connect-src must allow https://${host}; it has: ${allowed.join(' ')}`);
  }
  assert.deepEqual(allowed.filter((s) => s.includes('web-only')), []);
});

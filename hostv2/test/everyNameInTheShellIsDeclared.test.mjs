// EVERY NAME THE SHELL READS IS DECLARED WHERE IT IS READ (12/25/2026). The lodging form's backup-place row read `li`, a variable
// that lived inside another block: typing a backup name with its note empty threw "li is not defined" and took the screen down.
// The build never catches this (an unknown name is taken for a global), so it is checked here, over every file in hostv2/src.
import { test, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';
import globals from 'globals';

const traverse = traverseModule.default || traverseModule;
const SRC = fileURLToPath(new URL('../src', import.meta.url));
// `process` and the __NGW_ names are replaced at build time (vite.config.js `define`).
const KNOWN = new Set([...Object.keys({ ...globals.builtin, ...globals.browser }), 'process', '__NGW_BUILD__', '__NGW_RELEASE_TIMES__']);
// Found by this check and not yet fixed. Each throws inside a try, so it fails silently rather than crashing.
// SHRINK ONLY: adding a line needs the owner.
const OLD = {
  'HostShellV2.jsx moneyRows': 'UNDECL-1, out of scope: the "Worth having a plan for" rows never get their reason. Owner: Todd. Expires 1/15/2027.',
  'eventPool.js LS_CUSTOM': 'UNDECL-2, re-exported but not imported: the old single-event record is never migrated. Owner: Todd. Expires 1/15/2027.',
};

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(join(dir, e.name)) : /\.(m?js|jsx)$/.test(e.name) ? [join(dir, e.name)] : []);

test('no file in hostv2/src reads a name it never declared', () => {
  const found = [];
  for (const f of files(SRC)) {
    traverse(parse(readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }), {
      Program(p) { for (const name of Object.keys(p.scope.globals)) if (!KNOWN.has(name)) found.push(relative(SRC, f) + ' ' + name); },
    });
  }
  expect(found.sort()).toEqual(Object.keys(OLD).sort());
});

// A GUEST'S INVITATION MUST NOT DOWNLOAD THE PLAYBOOK CORPUS (12/23/2026). guestPayloadGate.spec.mjs measures the built bundle
// (and runs only in CI/Playwright); this reads the SOURCE import graph so a regression fails here, in seconds, and names the edge.
// Walks every STATIC import/export-from from InviteV2.jsx (a lazy import() is a separate chunk and is not followed) and fails if any
// path reaches the corpus, the 68 KB playbooks file, or the 3,000-line lodging engine.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement as h } from 'react';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');   // the app repo root: src/ and hostv2/
const ROOTS = { '@app/': path.join(SRC, 'src') + path.sep };
const EXT = ['', '.js', '.jsx', '.mjs', '/index.js'];
const RE = /^[ \t]*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]|^[ \t]*import\s*['"]([^'"]+)['"]/gm;

// a comment can hold an apostrophe or a quote ("// the host's total") and would end the import match early, hiding the edge: strip comments first.
// One pass: a string is kept whole, so a `//` or `/*` inside a string or inside a line comment cannot start the wrong comment.
export const stripComments = (src) => src.replace(/('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|\/\*[\s\S]*?\*\/|\/\/.*$/gm, (m, str) => str || '');

const resolveSpec = (from, spec) => {
  let base;
  const alias = Object.keys(ROOTS).find((a) => spec.startsWith(a));
  if (alias) base = path.join(ROOTS[alias], spec.slice(alias.length));
  else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec);
  else return null;                                                    // a package
  for (const e of EXT) { const f = base + e; if (fs.existsSync(f) && fs.statSync(f).isFile()) return f; }
  return null;
};
const rel = (f) => path.relative(SRC, f);

// every file statically reachable from `entry`, with the path that reached it
export const staticClosure = (entry, read = (f) => fs.readFileSync(f, 'utf8')) => {
  const seen = new Map([[entry, [entry]]]); const queue = [entry];
  while (queue.length) {
    const f = queue.shift(); let src;
    try { src = read(f); } catch { continue; }
    for (const m of stripComments(src).matchAll(RE)) {
      const t = resolveSpec(f, m[1] || m[2]);
      if (t && !seen.has(t)) { seen.set(t, [...seen.get(f), t]); queue.push(t); }
    }
  }
  return seen;
};

const ENTRY = path.join(SRC, 'hostv2', 'src', 'InviteV2.jsx');
const FORBIDDEN = ['src/lib/playbooks/index.js', 'src/lib/vendorAccountability/playbooks.js', 'src/lib/lodgingIntel.js'];

describe('the guest invite loads no corpus, no playbooks, no lodging engine', () => {
  const closure = staticClosure(ENTRY);
  for (const bad of FORBIDDEN) {
    it('no static path from InviteV2 to ' + bad, () => {
      const hit = closure.get(path.join(SRC, bad));
      expect(hit ? hit.map(rel).join('\n  -> ') : null, 'the import path that drags it in').toBeNull();
    });
  }
  it('the walker sees the invite closure (not an empty pass)', () => {
    expect(closure.size).toBeGreaterThan(40);
    expect(closure.has(path.join(SRC, 'src/lib/venueFor.js'))).toBe(true);
    expect(closure.has(path.join(SRC, 'src/lib/vendorAccountability/categoryMatch.js'))).toBe(true);
  });
  it('a multi-line import with an apostrophe comment is still seen (variant: // the host\'s total)', () => {
    const fake = path.join(SRC, 'hostv2', 'src', '__fake.jsx');
    const body = "import {\n  photoList, // the host's total\n  inviteStayLine, /* it's \"quoted\" */\n} from '@app/lib/lodgingIntel';";
    const c = staticClosure(fake, (f) => (f === fake ? body : fs.readFileSync(f, 'utf8')));
    expect(c.has(path.join(SRC, 'src/lib/lodgingIntel.js'))).toBe(true);
    expect(stripComments("const u = 'https://x.y/z'; // c's")).toBe("const u = 'https://x.y/z'; ");
  });
  it('a line comment holding a block-comment opener cannot eat the import after it (variant: // see src/lib/*.js)', () => {
    const fake = path.join(SRC, 'hostv2', 'src', '__fake.jsx');
    const body = "// see src/lib/*.js\nimport '@app/lib/playbooks/index.js';\n/* later */\n";
    const c = staticClosure(fake, (f) => (f === fake ? body : fs.readFileSync(f, 'utf8')));
    expect(c.has(path.join(SRC, 'src/lib/playbooks/index.js'))).toBe(true);
    const real = fs.readFileSync(ENTRY, 'utf8');
    const c2 = staticClosure(ENTRY, (f) => (f === ENTRY ? body + real : fs.readFileSync(f, 'utf8')));
    expect(c2.has(path.join(SRC, 'src/lib/playbooks/index.js'))).toBe(true);
    expect(stripComments("const a = 'x // y'; // z")).toBe("const a = 'x // y'; ");
  });
  it('the walker follows the edge it guards: a file that imports the playbooks DOES reach them', () => {
    const fake = path.join(SRC, 'hostv2', 'src', '__fake.jsx');
    const c = staticClosure(fake, (f) => (f === fake ? "import { x } from '@app/lib/vendorAccountability/playbooks.js';" : fs.readFileSync(f, 'utf8')));
    expect(c.has(path.join(SRC, 'src/lib/vendorAccountability/playbooks.js'))).toBe(true);
  });
});

describe('the leaves stay leaves', () => {
  it('categoryMatch.js imports nothing', () => {
    expect([...stripComments(fs.readFileSync(path.join(SRC, 'src/lib/vendorAccountability/categoryMatch.js'), 'utf8')).matchAll(RE)]).toEqual([]);
  });
  it('categoryMatch families are exactly the playbook keys (one table, one corpus)', async () => {
    const { CATEGORY_REGISTRY } = await import('../../src/lib/vendorAccountability/categoryMatch.js');
    const { PLAYBOOK_KEYS } = await import('../../src/lib/vendorAccountability/playbooks.js');
    expect([...new Set(CATEGORY_REGISTRY.map((r) => r[0]))].sort()).toEqual([...PLAYBOOK_KEYS].sort());
  });
  it('every name moved out of lodgingIntel / playbooks / workstreams is still exported from the old door, the same function', async () => {
    const L = await import('../../src/lib/lodgingIntel.js'); const S = await import('../../src/lib/inviteStay.js');
    for (const n of ['photoList', 'inviteStayLine', 'guestsBookTheBlock', 'isHostBookedRental', 'isPairTrip', 'lodgingPlatformFor', 'STAY_FROM_PICK', 'STAY_FROM_PLAN']) expect(L[n], n).toBe(S[n]);
    const P = await import('../../src/lib/vendorAccountability/playbooks.js'); const C = await import('../../src/lib/vendorAccountability/categoryMatch.js');
    expect(P.normalizeCategory).toBe(C.normalizeCategory); expect(P.questionSetFor).toBe(C.questionSetFor);
    const W = await import('../../src/lib/workstreams.js'); const B = await import('../../src/lib/bookedVendor.js');
    for (const n of ['BOOKED_STATUSES', 'isVendorBooked', 'isHiredVendor', 'bookedVendorIn']) expect(W[n], n).toBe(B[n]);
  });
});

describe('the lazy invite sockets actually render on the invite editor', () => {
  it('InviteSockets renders the dashed sockets for an event missing its optional fields, and nothing for a complete one', async () => {
    const { default: InviteSockets } = await import('../src/InviteSockets.jsx');
    const bare = renderToStaticMarkup(h(InviteSockets, { event: { name: 'x', date: '2027-01-22', time: '6pm', venue: 'Hall' } }));
    expect(bare).toContain('data-edit-sockets');
    expect(bare).toContain('Replies by +');
    expect(bare).toContain('+ Hosted by');
    const full = renderToStaticMarkup(h(InviteSockets, { event: { name: 'x', date: '2027-01-22', time: '6pm', venue: 'Hall', startTime: '18:00', startTimeSource: 'host', rsvpDeadline: '2027-01-12', hostContact: 'a@b.co', hostName: 'Margaret' } }));
    expect(full).not.toContain('Replies by +');
  });
  it('InviteV2 mounts it only in preview edit, through lazy + Suspense', () => {
    const inv = fs.readFileSync(ENTRY, 'utf8');
    expect(inv).toMatch(/lazy\(\(\) => import\('\.\/InviteSockets\.jsx'\)\)/);
    expect(inv).toMatch(/previewEdit && previewEdit !== 'card' && <Suspense fallback=\{null\}><InviteSockets event=\{event\} \/><\/Suspense>/);
  });
});

// ─── ONE HELPER MESSAGE, AS A RATCHET (owner 12/18/2026: "we shouldn't have several paths doing different things") ───
// Every door that writes to a helper reads ONE composer, src/lib/doItForMe.js draftHelperMessage, through
// src/lib/helperJob.js helperMessageFor, and sends through ONE sheet. Before this there were four composers
// (draftHelperConfirm, draftHelperBrief, buildHelperAsk, the server's compose_helper_email) and six send doors,
// and only one of them carried the helper's link. This fails if a second per-helper composer comes back:
//   · a retired composer's name in code (comments are not code),
//   · another exported function that writes a message to a helper,
//   · another file that says the composer's own lines ("You're on for:", "Your times on the day:"),
//   · a call that emails a helper without the words the host read.
// The group brief (draftHelperBrief, "Everyone's part today") is the one grandfathered second composer, named here so it can
// only be paid down (slice 2), never copied. Red-proofed in the report: each fault reintroduced, each watched failing.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { REPO } from '../scripts/singleSourceCensus.mjs';

const walk = (dir, exts, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '__tests__') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out); else if (exts.some((x) => e.name.endsWith(x)) && !/\.(test|spec)\./.test(e.name)) out.push(p);
  }
  return out;
};
const FILES = [...walk(path.join(REPO, 'hostv2/src'), ['.js', '.jsx']), ...walk(path.join(REPO, 'src/lib'), ['.js', '.jsx'])];
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
// Code only: line comments and block comments removed (a comment may name what was retired).
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
const SRC = FILES.map((f) => ({ f: rel(f), text: code(fs.readFileSync(f, 'utf8')) }));

const RETIRED = ['draftHelperConfirm', 'buildHelperAsk', 'helperJobMessage', 'helperHandoffPatch', 'sendHelperJob', 'emailHelperFor'];
const ALLOWED_HELPER_WRITERS = new Set(['draftHelperMessage', 'draftHelperBrief']);   // the group brief is slice 2's

describe('one helper message: a second composer is a failure', () => {
  it('(premise) the scan found the composer and the shell', () => {
    expect(SRC.find((s) => s.f === 'src/lib/doItForMe.js')?.text).toContain('export function draftHelperMessage');
    expect(SRC.some((s) => s.f === 'hostv2/src/HostShellV2.jsx')).toBe(true);
  });
  for (const name of RETIRED) {
    it(name + ' is retired: no code names it', () => {
      expect(SRC.filter((s) => new RegExp('\\b' + name + '\\b').test(s.text)).map((s) => s.f)).toEqual([]);
    });
  }
  it('no other exported function writes a message to a helper', () => {
    const found = [];
    for (const s of SRC) {
      for (const m of s.text.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g)) {
        const n = m[1];
        // a composer of words for a helper: draft*/compose*/build* with Helper in its name, or a helper's Message/Ask/Job text
        if (/^(draft|compose|build|write)\w*Helper\w*$|^(draft|compose|build|write)Helper\w*$|^helper(Message|Ask|Job)Text\w*$/i.test(n) && !ALLOWED_HELPER_WRITERS.has(n)) found.push(s.f + ' ' + n);
      }
    }
    expect(found, 'the one composer is draftHelperMessage (src/lib/doItForMe.js)').toEqual([]);
  });
  it('only the composer says the helper message\u2019s own lines', () => {
    const say = (needle) => SRC.filter((s) => s.text.includes(needle)).map((s) => s.f);
    expect(say('You\u2019re on for:')).toEqual(['src/lib/doItForMe.js']);
    expect(say('Your times on the day:')).toEqual(['src/lib/doItForMe.js']);
    expect(say('Quick confirm for')).toEqual(['src/lib/doItForMe.js']);
  });
  it('the shell emails a helper only with the words the host read, from the one sheet', () => {
    const shell = SRC.find((s) => s.f === 'hostv2/src/HostShellV2.jsx').text;
    const calls = [...shell.matchAll(/emailHelperJob\(([^)]*)\)/g)].map((m) => m[1]);
    expect(calls.length, 'exactly one door sends the helper email').toBe(1);
    expect(calls[0].split(',').length, 'emailHelperJob(eventId, name, words)').toBe(3);
    // and every other source goes through lib/api/helperLink, which has no other caller
    expect(SRC.filter((s) => s.f !== 'hostv2/src/HostShellV2.jsx' && s.f !== 'src/lib/api/helperLink.js' && /\bemailHelperJob\(/.test(s.text)).map((s) => s.f)).toEqual([]);
  });
  it('every door that writes to a helper reads helperMessageFor', () => {
    const shell = SRC.find((s) => s.f === 'hostv2/src/HostShellV2.jsx').text;
    expect(shell).toMatch(/helperMessageFor\(\{/);
    expect(shell).not.toMatch(/draftHelper(?!Brief|Message)\w*\(/);
  });
});

describe('a helper sheet re-voices as ONE helper (12/18/2026)', () => {
  const hsv = fs.readFileSync(path.join(REPO, 'hostv2/src/HostShellV2.jsx'), 'utf8');
  it('the voices ask for the singular helper audience when the sheet is a helper’s, not the title’s guess', () => {
    expect(hsv).toMatch(/\(sheet && sheet\.helperId\) \? 'helper' : draftAudience\(/);
  });
});

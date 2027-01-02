// ─── WHAT'S COUNTED, REBUILT: ITS WORDS HAVE ONE HOME, ITS GLYPHS ONE TABLE (owner 12/17/2026) ──
// Source-level ratchets (no browser): the panel's sentences live in lib/planProgress (planPartsPanelCopy, PLAN_PANEL_COPY) and
// nowhere else; every plan part has a mark from the one PART_GLYPH table, each a real name of the glyph family; the old panel's
// flaws (the run-together sentence, "need unblocking", the second Close, the per-row green "set") cannot come back; and the two
// tap fixes (the phone strip opens Your plan with the panel open; the sidebar header navigates) stay.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PART_GLYPH } from '../../src/lib/planProgress.js';
import { GLYPH_NAMES } from '../src/glyphs.jsx';

const src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const SHELL = src('HostShellV2.jsx'), PARTS = src('WhatsCountedParts.jsx'), NAMES = src('partTitle.js');

describe('every part has a mark, from one table', () => {
  it('each value is a name the glyph family draws', () => {
    for (const [id, name] of Object.entries(PART_GLYPH)) expect([id, GLYPH_NAMES.includes(name)]).toEqual([id, true]);
  });
  it('every part id the shell can name has an entry (AREA_LABELS, in partTitle.js, is the one list of ids)', () => {
    const block = NAMES.slice(NAMES.indexOf('const AREA_LABELS = {'), NAMES.indexOf('};', NAMES.indexOf('const AREA_LABELS = {')));
    const ids = [...block.matchAll(/\b([a-z]+):\s*'/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) expect([id, typeof PART_GLYPH[id]]).toEqual([id, 'string']);
  });
});

describe('the panel says its words once', () => {
  it('the headline, state words and footer are not typed in the shell or the component', () => {
    for (const [name, text] of [['HostShellV2.jsx', SHELL], ['WhatsCountedParts.jsx', PARTS]]) {
      for (const phrase of ['still open.', 'is still open', 'Everything is set', 'Nothing is set yet', 'Basics are what your plan has to settle', 'Needs you']) {
        const hits = text.split('\n').filter((l) => l.includes(phrase) && !/^\s*(\/\/|\/\*|\*)/.test(l) && !/SHELL_STATE|title=|aria-label|Needs you now|Needs you'|'Needs you/.test(l));
        expect([name, phrase, hits.length]).toEqual([name, phrase, 0]);
      }
    }
  });
  it('the old panel’s flaws are gone', () => {
    expect(SHELL).not.toMatch(/need' \+ \(n\('Blocked'\)|unblocking/);
    expect(SHELL).not.toContain('Your plan, part by part');
    expect(SHELL).not.toContain('data-wc-close');
    expect(SHELL).not.toContain('Close what’s counted');
    expect(SHELL).not.toContain('What needs you today is at the top of the board.');
    expect(PARTS).not.toMatch(/planPartsWord\(planParts\)|style=\{\{[^}]*var\(--ok\)/);
  });
  it('a part is named by partTitle, never by its ask: the open row’s name is nameOf(id)', () => {
    expect(PARTS).toContain('{nameOf(p.id)}');
    expect(SHELL).toContain('nameOf={(id) => partTitle(event, id)}');
  });
  it('one Close: the bar’s, from the one copy table', () => {
    expect(SHELL.match(/PLAN_PANEL_COPY\.close/g)).toHaveLength(1);
    expect(SHELL).toContain('data-wc-bar');
  });
});

describe('the two tap fixes', () => {
  it('the phone strip opens Your plan with What’s counted already open', () => {
    expect(SHELL).toContain("<PlanLights {...pl} onOpen={() => { goShellTab('plan'); setHandledOpen(true); }} />");
  });
  it('the sidebar’s Your plan header navigates, keeps its aria, and is no longer a disclosure', () => {
    const a = SHELL.indexOf('className="srail-t srail-prog" data-side-prog');
    const block = SHELL.slice(a, SHELL.indexOf('</button>', a));
    expect(block).toContain("onClick={() => goShellTab('plan')}");
    // owner 12/29/2026, "drop the heading": no words over the sidebar's tiles in the depth look; the group is named for a screen reader only
    expect(block).not.toContain('aria-label');
    expect(block).not.toContain('Sections');
    expect(SHELL).toContain("aria-label={noHead ? 'Your plan' : undefined}");
    expect(SHELL).toContain('<span className="srail-prog" hidden />');
    expect(block).not.toMatch(/aria-expanded|aria-controls|setHandledOpen/);
  });
});

// ─── STATE IS A LIGHT, SHAPE IS DEPTH (owner 12/10/2026 4:57–5:01 AM) ────────
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { planDial } from '../src/neuMode.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const CSS = read('neu-states.css');
const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

describe('one set of state tokens, applied by state', () => {
  it('is loaded by the depth look and defines done, now, pick and the radii as tokens', () => {
    expect(read('neu.css')).toContain("@import './neu-states.css';");
    // --neu-done is the green LIGHT: a core lifted from the done green, ringed by it (owner 12/10,
    // "no outline / outline": green wears the ring amber does).
    expect(CSS).toContain('--neu-glow-done: 0 0 0 1px var(--neu-status-done),');
    for (const t of ['--neu-done: color-mix(in srgb, var(--neu-status-done)', '--neu-now: var(--neu-status-now);', '--neu-ring-done:', '--neu-ring-pick:', '--neu-r-key:', '--neu-r-card:'])
      expect(CSS).toContain(t);
  });
  it('words are ink (links too); a pick is the blue light; done is green, never blue', () => {
    expect(CSS).toContain('--steel-soft: var(--neu-c-ink);');
    expect(CSS).toContain('--sel-line: var(--neu-status-now);');
    expect(CSS).toContain('[aria-checked="true"] > .radio::after');
    expect(CSS).toContain('.optrow.on .optdot{ background:var(--neu-now);');
    expect(CSS).toContain('.mini[aria-pressed="true"]::before');
    expect(CSS).toContain('.mark.s-now::before{ background:var(--neu-now);');
    expect(CSS).toContain('.yp-row:has(.yp-st.is-done)::after{');
    expect(CSS).toContain('.partbar .spent{ background:var(--neu-done); }');
  });
  it('light keys carry the lower rim; a part that needs you is lifted with the amber light on its bottom edge (canvas C1)', () => {
    expect(read('theme.js')).toContain("set('--neu-c-rim-lo', isLight ? NEU.edge : 'transparent');");
    expect(CSS).toContain('inset -1px -1px 0 var(--neu-c-rim-lo), inset 1px 1px 0 var(--neu-c-edge-hi)');
    expect(CSS).toContain('.yp-row:has(.yp-st.is-now){ transform:translateY(var(--neu-lift-y)); box-shadow:var(--neu-lift), var(--neu-lip-needs); }');
  });
  it('the lip, the LED and the tint are tokens in neuTokens.json, read by theme.js', () => {
    const T = JSON.parse(read('neuTokens.json')).status;
    expect(T.tintPct).toBe(30);
    expect(T.lip).toMatchObject({ width: 3, mix: 90, glowMix: 70 });
    expect(read('theme.js')).toContain("set('--neu-lip-mix', ST.lip.mix + '%');");
    expect(CSS).toContain('inset 0 calc(-1 * var(--neu-lip-w)) 0 color-mix(in srgb, var(--neu-status-needs) var(--neu-lip-mix), transparent)');
  });
  it('rings and glows drawn with --steel-soft stay the blue light; the first-tap cue steps aside (12/10 6:06)', () => {
    expect(CSS).toContain('[data-neu][data-neu] [data-cue]{ outline:none; animation:none; }');
    expect(CSS).toContain(':focus-visible, [data-neu][data-neu] .field:focus{ outline-color:var(--neu-now); }');
  it('Food: one number when the range is one; done figures are ink with the green light; the current source is pressed with the blue light', () => {
    const SHELL = read('HostShellV2.jsx');
    expect(SHELL).toContain("return fmt(at.low) === fmt(at.high) ? fmt(at.low) : fmt(at.low) + '–' + fmt(at.high);");
    expect(SHELL).toContain("valueProps={done ? { 'data-neu-done': '' } : undefined}");
    expect(CSS).toContain('[data-neu][data-neu] [data-neu-done]{ color:var(--neu-c-ink) !important; }');
    expect(CSS).toContain('.srctier.on .srctier-name::before{');
  });
  it('a sheet\'s pick-one rows: raised, a dark well until picked, then pressed with the blue light (SH2 Prices)', () => {
    expect(CSS).toContain('.sl-row[role="radio"][aria-checked="true"] .nr-l::before{ background:var(--neu-now);');
  });
  it('working is the blue light, pulsing; green only when done', () => {
    expect(CSS).toContain('.store-busy-dot, [data-neu][data-neu] .busy-dot{ background:var(--neu-now);');
  it('Your plans: each plan a raised card with its dial; the open one lifted with the blue light (HX6)', () => {
    expect(planDial(4)).toEqual({ n: '4', u: 'days' });
    expect(planDial(null)).toEqual({ n: '—', u: 'no date' });
    expect(planDial(540)).toEqual({ n: '18', u: 'months' });
    expect(read('PlanSwitcherSheet.jsx')).toContain('<span className="neu-plan-dial" aria-hidden="true">');
    expect(read('PlanSwitcherSheet.jsx')).toContain('<div className="sl-panel" data-plans="open-now">');
    expect(CSS).toContain('[data-plan-switcher] .sl-item.is-cur{ box-shadow:var(--neu-raise), var(--neu-lip-now); }');
  it('every status word on a row carries its light (sweep 12/10)', () => {
    expect(read('VendorsPartPage.jsx')).toContain("['Confirmed', 'Booked', 'Paid', 'Deposit Paid'].includes(v.status) ? 'ok' : v.status === 'Contracted' ? 'next' : ''");
    expect(CSS).toContain('[data-neu][data-neu] .gk .val.ok::before{ background:var(--neu-done);');
    expect(CSS).toContain('.gk .val.warn::before, [data-neu][data-neu] .gk .val.warnv::before{ background:var(--neu-status-needs);');
  it('the runway reads: both ends named, late is amber, the day is blue (12/10 6:04)', () => {
    expect(CSS).toContain('.pulse-rw > .pulse-ends > span:first-child, [data-neu][data-neu][data-neu] .pulse-rw > .pulse-ends > span:last-child{ display:inline; }');
    expect(CSS).toContain('.pulse-mk.is-late{ background:var(--neu-status-needs);');
  });
  it('the calendar rail shows a dot for every coming day, above the track', () => {
    expect(CSS).toContain('.neu-rail-b.is-open .neu-rail-dot::before{ width:10px; height:10px; background:var(--neu-c-muted);');
    expect(CSS).toContain('.neu-rail-dot{ position:absolute; left:-58px;');
  });
  it('tokens only, scoped, no gradients', () => {
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    for (const m of body.matchAll(/([^{}]+)\{/g)) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(one.startsWith('[data-neu]')).toBe(true);
  });
});

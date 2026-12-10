// ─── YOU & SETTINGS IN THE DEPTH LOOK (owner 12/10/2026: "complete parity"; canvas NV5–NV8, NV10, C21) ──
// Behind ?neu=1 the sheet has ONE heading, an index of raised keys, and a section per key. Off the flag every block
// still shows, in the same order, with no extra element.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const JSX = fs.readFileSync(path.join(SRC, 'HostShellV2.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');
const start = JSX.indexOf("{sheet.kind === 'settings' && (() => {");
const end = JSX.indexOf("{sheet.kind === 'thanks'", start);
const block = JSX.slice(start, end);
const cssAt = NEU.indexOf('── YOU & SETTINGS (canvas NV5');
const css = NEU.slice(cssAt);

describe('You & settings in the depth look', () => {
  it('the duplicate eyebrow and "Your setup" heading is off under the flag only', () => {
    expect(block).toContain('{!neuMode && (<SheetHero');
    expect(block).toContain('star="Your setup"');
  });
  it('the index keeps the one honest line and opens a section per key', () => {
    expect(block).toContain('Nothing is guessed about you.');
    for (const k of ['account', 'plan', 'area', 'alerts', 'look', 'data', 'help', 'improve']) expect(JSX).toContain("k: '" + k + "'");
    for (const k of ['account', 'plan', 'area', 'alerts', 'look', 'data', 'help', 'improve']) expect(block).toContain("show('" + k + "')");
    expect(JSX).toContain("label: 'Your account'");
    expect(JSX).toContain("label: 'How you plan'");
    expect(JSX).toContain("label: 'Help improve the app'");
  });
  it('off the flag every block shows and no wrapper element is added', () => {
    expect(block).toContain('const show = (k) => !neuMode || nsec === k;');
    expect(block).toContain("const SetWrap = neuMode && nsec ? 'div' : Fragment;");
  });
  it('the existing controls are reused, not copied', () => {
    expect(block.match(/<AreaField /g).length).toBe(1);
    expect(block.match(/<DeviceNotificationsRow /g).length).toBe(1);
    expect(block.match(/<OptionList /g).length).toBe(2);
    expect(block.match(/<HostPhotoRow /g).length).toBe(1);
    expect(block.match(/<VersionAndWhatsNew/g).length).toBe(1);
  });
  it('a key opens the sheets that already exist (reminders, feeling stuck, ask)', () => {
    expect(block).toContain("openFrom({ kind: 'remind' })");
    expect(block).toContain("openFrom({ kind: 'help' })");
    expect(block).toContain("openFrom({ kind: 'ask' })");
  });
  it('the sign-in door opens on the account section', () => {
    expect(block).toContain("(sheet.account || sheet.keep ? 'account' : '')");
  });
  it('nothing the app cannot back is drawn (C21 times, quiet hours, email)', () => {
    expect(block).not.toMatch(/Quiet after|By email|Midday/);
  });
  it('every rule is behind the flag, with no colour literal and no gradient', () => {
    const sel = css.split('\n').filter(l => l.includes('{') && !l.startsWith(' ') && !l.startsWith('/*'));
    expect(sel.length).toBeGreaterThan(10);
    for (const l of sel) for (const part of l.slice(0, l.indexOf('{')).split(',')) expect(part.trim()).toMatch(/^\[data-neu\]/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
  it('the keys are raised, a lit one wears the blue light, nothing is amber words', () => {
    expect(css).toContain('box-shadow:var(--neu-raise)');
    expect(css).toContain('[data-neu] .neu-set-key[data-lit]::after');
    expect(css).toContain('--neu-status-now');
    expect(css).not.toContain('--neu-status-needs');
  });
});

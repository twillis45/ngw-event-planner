// ─── HOUSEHOLDS ARE TRAYS, SEATS ARE A ROOM, TEXT THE REST (canvas GI/GI3, GI2, GI6; owner's list item 6) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const rd = (...p) => fs.readFileSync(path.join(__dirname, '..', '..', ...p), 'utf8');
const PAGE = rd('src', 'guestsKit', 'GuestsPage.jsx');
const TQ = rd('src', 'guestsKit', 'TextQueue.jsx');
const KIT = rd('src', 'guestsKit', 'kit.css');
const NEU = rd('hostv2', 'src', 'neu.css');

describe('a group of guests sits on one pressed-in tray', () => {
  it('wraps the rows households() already groups, and is out of the layout off the flag', () => {
    expect(PAGE).toContain('<div className="hh-tray" data-tray={x.group || \'none\'}>{x.guests.map(row)}</div>');
    expect(KIT).toContain('.gk .hh-tray { display: contents; }');
    expect(NEU).toMatch(/\[data-neu\] \.gk\.gk-v2 \.hh-tray\{[^}]*box-shadow:var\(--neu-press\)/);
  });
});

describe('the room of seats counts the people the headcount already counts', () => {
  it('filled is a yes, capped at twelve with +N, hidden off the flag', () => {
    expect(PAGE).toContain('const SEAT_CAP = 12;');
    expect(PAGE).toContain("k < counts.yes ? 'on' : 'off'");
    expect(PAGE).toContain('+{total - shown}');
    expect(KIT).toContain('.gk .seats, .gk .tq-tok { display: none; }');
    expect(NEU).toContain('.seat.on::after{');
    expect(NEU).toContain('background:var(--neu-status-done)');
  });
});

describe('text the rest wears her token and sends nothing new', () => {
  it('the queue still only opens messages; the token is drawn from data-ini', () => {
    expect(TQ).toContain('data-ini={iniOf(name)}');
    expect(TQ).toContain('href={smsHref(g, body, own)}');
    expect(NEU).toContain('.tq-tok::before{ content:attr(data-ini); }');
  });
});

describe('the new block keeps the rules', () => {
  const block = NEU.slice(NEU.indexOf('HOUSEHOLDS ARE TRAYS'));
  it('every selector is scoped, with no colour literal and no gradient', () => {
    for (const line of block.split('\n').filter((l) => l.includes('{') && !l.startsWith('/*') && !l.startsWith('   '))) {
      for (const part of line.slice(0, line.indexOf('{')).split(',')) expect(part.trim().startsWith('[data-neu]') || part.trim().startsWith('.neu-')).toBe(true);
    }
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});

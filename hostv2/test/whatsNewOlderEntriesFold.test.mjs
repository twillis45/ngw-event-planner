// ─── WHAT'S NEW: OLDER ENTRIES FOLD (owner, 12/30/2026; month headings 1/2/2027) ─
// The newest entry shows in full. Each older one is a closed button with its date
// and headline; a tap opens its bullets (the tap itself is measured in
// e2e/whatsNewOlderEntriesFold.spec.mjs). Month headings stand over the folded
// list, each derived from the entry's own date, and they are the only new words.
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import real from '../src/whatsNew.json';
import { WhatsNewList } from '../src/WhatsNew.jsx';

const render = (entries, props = {}) => renderToStaticMarkup(createElement(WhatsNewList, { entries, releaseTimes: {}, ...props }));
const text = (h) => h.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').split('|').filter(Boolean);
const months = (h) => [...h.matchAll(/<h3 class="whats-new-month">([^<]*)<\/h3>/g)].map((m) => m[1]);
const folds = (h) => [...h.matchAll(/<button [^>]*class="whats-new-fold"[^>]*>/g)].map((m) => m[0]);

const LIST = [
  { date: '2027-01-02', headline: 'Newest', bullets: ['Newest bullet.', 'Second newest bullet.'] },
  { date: '2027-01-01', headline: 'Same month', bullets: ['Hidden one.'] },
  { date: '2026-12-31', headline: 'Last year', bullets: ['Hidden two.'] },
  { date: '2026-12-01', headline: 'Also December', bullets: ['Hidden three.'] },
  { date: '2026-11-30', headline: 'November', bullets: ['Hidden four.'] },
];

describe('What’s new folds the older entries', () => {
  it('shows the newest in full and each older one as a closed date-and-headline button', () => {
    const h = render(LIST);
    expect(h).toContain('<li>Newest bullet.</li>');
    expect(h).toContain('<li>Second newest bullet.</li>');
    for (const e of LIST.slice(1)) {
      expect(h).toContain(e.headline);
      expect(h).not.toContain(e.bullets[0]);
    }
    expect(folds(h).length).toBe(4);
    for (const b of folds(h)) {
      expect(b).toContain('type="button"');
      expect(b).toContain('aria-expanded="false"');
    }
  });

  it('heads the folded list by month, and adds no other words', () => {
    const h = render(LIST);
    expect(months(h)).toEqual(['January 2027', 'December 2026', 'November 2026']);
    expect(text(h)).toEqual([
      'Jan 2, 2027', 'Newest', 'Newest bullet.', 'Second newest bullet.',
      'January 2027', 'Jan 1, 2027', 'Same month',
      'December 2026', 'Dec 31, 2026', 'Last year', 'Dec 1, 2026', 'Also December',
      'November 2026', 'Nov 30, 2026', 'November',
    ]);
  });

  it('takes the month from the entry’s date, not from the release’s clock', () => {
    const h = render([LIST[0], { date: '2026-11-30', through: 'v2026.11.30.15', headline: 'Late', bullets: ['B.'] }],
      { releaseTimes: { 'v2026.12.01.1': '2026-12-01T05:08:00Z' }, timeZone: 'America/New_York' });
    expect(months(h)).toEqual(['November 2026']);
  });

  it('a single entry has no heading and nothing to fold', () => {
    const h = render(LIST.slice(0, 1));
    expect(months(h)).toEqual([]);
    expect(folds(h)).toEqual([]);
  });

  it('holds on the real list: one open, the rest folded, each month once', () => {
    const h = render(real);
    expect(folds(h).length).toBe(real.length - 1);
    expect((h.match(/<li>/g) || []).length).toBe(real[0].bullets.length);
    expect(months(h).length).toBe(new Set(real.slice(1).map((e) => e.date.slice(0, 7))).size);
  });
});

// ─── WHAT'S NEW SAYS EACH THING ONCE, IN ORDER, IN US ENGLISH (owner, 12/4/2026) ─
//
// The owner asked "Is What's New correct?" and it wasn't: the release that made
// the new layout everyone's (v2026.12.04.1) left that out, two v2026.12.03.6
// entries said the same two things twice, and a draft written for that layout
// sat under Dec 1 with no `through`, so it read as shipped three days early.
// The owner's rule: fix it systematically. This guard holds src/whatsNew.json
// to the shape a host reads, so the next slip fails here, not in their hands.
//
// whatsNewIsCurrent.test.mjs keeps the list from falling behind the releases;
// this one keeps what is on it straight.
import { describe, it, expect } from 'vitest';
import entries from '../src/whatsNew.json';
import { PLACEHOLDER_THROUGH, placeholderAllowed } from '../../scripts/calver.mjs';

const ISO = /^\d{4}-\d\d-\d\d$/;
const CALVER = /^v\d{4}\.\d\d\.\d\d\.\d+$/;
const calverKey = (t) => t.slice(1).split('.').map(Number);
const calverCmp = (a, b) => { const x = calverKey(a), y = calverKey(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

// THE ENTRIES FROM BEFORE `through` (11/22–11/24/2026). The per-release rule
// began with "See the full invite" (v2026.11.24.11); the seventeen entries
// under it were written before there was a `through` to give, and none can be
// made up now. They are frozen: the tail may not grow, and nothing newer may
// join it.
const LEGACY_TAIL = 17;
const LEGACY_LAST_DAY = '2026-11-24';

// ─── near repeats ────────────────────────────────────────────────────────────
// Two bullets say the same thing when they open with the same four words
// ("Retry now shows only …") or when most of the shorter one's words are in
// the longer one. Words are lower-cased with apostrophes dropped; the small
// words every sentence shares are not counted. 0.6 was measured on the file:
// the two repeats this guard was written for scored 0.75 and 0.50 (+ the same
// opening); the closest pair that says different things scored 0.50
// (a pescatarian main vs. every other diet's line, both "your food list adds").
const SMALL = new Set(('a an the and or but of to in on at for with by from as is are was were be been it its this that these those '
  + 'you your youre yours we our they their them now no not only so than then there here what which who when where how can could '
  + 'will would just also up out into over all any each every one more before after has have had do does did if same like').split(' '));
const words = (s) => s.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) || [];
const content = (s) => new Set(words(s).filter((w) => w.length > 2 && !SMALL.has(w)));
export function nearRepeat(a, b) {
  const wa = words(a), wb = words(b);
  if (wa.join(' ') === wb.join(' ')) return 'the same words';
  if (wa.length >= 4 && wa.slice(0, 4).join(' ') === wb.slice(0, 4).join(' ')) return `the same opening, "${wa.slice(0, 4).join(' ')}"`;
  const A = content(a), B = content(b);
  const small = Math.min(A.size, B.size);
  if (!small) return null;
  const shared = [...A].filter((w) => B.has(w));
  const overlap = shared.length / small;
  return overlap >= 0.6 ? `${Math.round(overlap * 100)}% the same words (${shared.join(', ')})` : null;
}

// ─── US English ──────────────────────────────────────────────────────────────
// The app is written for US hosts. A British spelling that slips in reads as
// a mistake. Each pattern is a spelling, not a word, so "cancel" passes and
// "cancelled" doesn't.
const BRITISH = [
  /\bcancell(ed|ing)\b/i, /\bcolours?\b/i, /\bfavourite/i, /\bhonour/i, /\bbehaviour/i, /\bneighbour/i,
  /\bcentre/i, /\btheatre/i, /\bmetres?\b/i, /\blitres?\b/i, /\b(organ|real|recogn|apolog|personal|custom|priorit|summar|categor|minim|maxim|optim|emphas)is(e|ed|es|ing|ation)\b/i,
  /\bcatalogue/i, /\bcheque/i, /\bgrey/i, /\blabell(ed|ing)\b/i, /\btravell(ed|ing|er)\b/i, /\bmodell(ed|ing)\b/i, /\bjewellery/i,
  /\bprogramme/i, /\blicence/i, /\bdefence/i, /\boffence/i, /\bwhilst\b/i, /\bamongst\b/i, /\banalys(e|ed|ing)\b/i,
  /\bfulfil\b/i, /\benrol\b/i, /\btyres?\b/i, /\bcosy\b/i, /\bmum\b/i, /\bfavour/i, /\bflavour/i, /\bpractise/i,
];
export function britishIn(s) {
  return BRITISH.map((re) => (s.match(re) || [])[0]).filter(Boolean);
}

describe('the rules, on fixtures', () => {
  it('a near repeat is caught; a different claim with a shared phrase is not', () => {
    expect(nearRepeat('Retry now shows only for a plan with its own unsent change.', 'Retry now shows only when this plan has a change waiting.')).toMatch(/opening/);
    expect(nearRepeat(
      'Your changes to a plan made while you were signed in to another account wait on this device until you sign in there.',
      'A plan made while signed in to a different account is never saved here. Its changes wait on this device for its own account.',
    )).toMatch(/% the same words/);
    expect(nearRepeat(
      'When a guest replies gluten-free or halal, your food list adds what they need, a meatless main when every main is off their plate.',
      'When a guest’s meal is Pescatarian and your menu has no fish, your food list adds them to the meatless main, so they have a real plate.',
    )).toBeNull();
  });

  it('British spellings are caught; American ones pass', () => {
    expect(britishIn('A vendor cancelling once you’ve booked one.')).toEqual(['cancelling']);
    expect(britishIn('The colour and the centre.')).toEqual(['colour', 'centre']);
    expect(britishIn('Personalise it.')).toEqual(['Personalise']);
    expect(britishIn('A vendor canceling; the colors and the center; personalize it; cancel.')).toEqual([]);
  });
});

describe('src/whatsNew.json', () => {
  it('every entry has a date, a headline and at least one bullet', () => {
    for (const [i, e] of entries.entries()) {
      const at = `entry ${i} (${e && e.headline})`;
      expect(e.date, at).toMatch(ISO);
      expect(typeof e.headline, at).toBe('string');
      expect(e.headline.trim().length, at).toBeGreaterThan(0);
      expect(Array.isArray(e.bullets), at).toBe(true);
      expect(e.bullets.length, at).toBeGreaterThan(0);
      for (const b of e.bullets) {
        expect(typeof b, at).toBe('string');
        expect(b.trim().length, at).toBeGreaterThan(0);
      }
    }
  });

  it('entries that ship together never say the same thing twice', () => {
    const byRelease = new Map();
    entries.forEach((e, i) => { if (e.through) byRelease.set(e.through, [...(byRelease.get(e.through) || []), i]); });
    const repeats = [];
    for (const [through, ids] of byRelease) {
      for (let x = 0; x < ids.length; x++) {
        for (let y = x + 1; y < ids.length; y++) {
          for (const a of entries[ids[x]].bullets) {
            for (const b of entries[ids[y]].bullets) {
              const why = nearRepeat(a, b);
              if (why) repeats.push(`${through}: "${entries[ids[x]].headline}" and "${entries[ids[y]].headline}" share ${why}:\n  ${a}\n  ${b}`);
            }
          }
        }
      }
    }
    expect(repeats, repeats.join('\n')).toEqual([]);
  });

  it('every entry names its release, except one unreleased entry at the top and the frozen entries from before `through`', () => {
    const tail = entries.length - LEGACY_TAIL;
    const wrong = [];
    entries.forEach((e, i) => {
      if (i >= tail) {
        if (e.through !== undefined) wrong.push(`entry ${i} "${e.headline}" is in the frozen tail but has a through`);
        if (e.date > LEGACY_LAST_DAY) wrong.push(`entry ${i} "${e.headline}" (${e.date}) is newer than the frozen tail allows`);
        return;
      }
      if (i === 0 && e.through === undefined) return; // not released yet
      // A PR's entries say `next` until the merge stamps the real release in
      // (scripts/calver.mjs). A run of them at the very top, on a PR run only:
      // main, the nightly and the deploy refuse it.
      if (e.through === PLACEHOLDER_THROUGH) {
        if (!placeholderAllowed()) wrong.push(`entry ${i} "${e.headline}": through is the placeholder "${PLACEHOLDER_THROUGH}", which only a PR may carry; the merge writes the real release (node scripts/calver.mjs stamp-whats-new)`);
        else if (entries.slice(0, i).some((x) => x.through !== PLACEHOLDER_THROUGH)) wrong.push(`entry ${i} "${e.headline}": a placeholder must sit above every named release`);
        return;
      }
      if (typeof e.through !== 'string' || !CALVER.test(e.through)) wrong.push(`entry ${i} "${e.headline}" (${e.date}): through is ${JSON.stringify(e.through)}, not vYYYY.MM.DD.N`);
    });
    expect(wrong, wrong.join('\n')).toEqual([]);
    // The tail really is the run with no `through`: the entry just above it has one.
    expect(entries[tail - 1].through).toMatch(CALVER);
  });

  it('going down the list, dates and releases never move forward', () => {
    const wrong = [];
    let lastThrough = null;
    entries.forEach((e, i) => {
      if (i > 0 && e.date > entries[i - 1].date) wrong.push(`entry ${i} "${e.headline}" (${e.date}) is under an older one (${entries[i - 1].date})`);
      if (e.through && CALVER.test(e.through)) {
        if (lastThrough && calverCmp(e.through, lastThrough) > 0) wrong.push(`entry ${i} "${e.headline}" (${e.through}) is under ${lastThrough}`);
        lastThrough = e.through;
      }
    });
    expect(wrong, wrong.join('\n')).toEqual([]);
  });

  it('is written in US English', () => {
    const wrong = [];
    entries.forEach((e, i) => {
      for (const t of [e.headline, ...e.bullets]) {
        const hits = britishIn(t);
        if (hits.length) wrong.push(`entry ${i} "${e.headline}": ${hits.join(', ')}`);
      }
    });
    expect(wrong, wrong.join('\n')).toEqual([]);
  });
});

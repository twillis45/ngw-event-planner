// What's new (owner, 11/22/2026): the version line at the foot of You &
// settings opens a short, plain list of recent changes, read from the checked-in
// whatsNew.json (date, a headline with no version number, 1–3 bullets). Written
// by hand: PR titles and handoff notes are for us, not for a host. No new tab,
// no new sheet; it opens in place under the version line.
// test/whatsNewIsCurrent.test.mjs pins the list, the guard (whatsNewIsBehind in
// scripts/calver.mjs, never imported here: it is Node-only) and the markup.
import { useState } from 'react';
import ALL_ENTRIES from './whatsNew.json';
import { NO_PASS_SALES } from '@app/lib/nativeBuild';
import { BUILD, buildLabel } from './BuildLine.jsx';

const fmtDate = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  // Noon UTC: the same calendar day in every zone a host can be in.
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};

// The iOS app sells nothing, so its release notes don't mention the pass.
const SALES = /\bpass\b|refund|checkout/i;
const ENTRIES = NO_PASS_SALES
  ? ALL_ENTRIES.filter((e) => !SALES.test(e.headline)).map((e) => ({ ...e, bullets: e.bullets.filter((b) => !SALES.test(b)) })).filter((e) => e.bullets.length)
  : ALL_ENTRIES;

// When each release went out, baked by vite.config.js from the release tags
// (owner, 11/25/2026). Empty in a build without tags.
// eslint-disable-next-line no-undef
const RELEASE_TIMES = typeof __NGW_RELEASE_TIMES__ !== 'undefined' ? __NGW_RELEASE_TIMES__ : {};

// vYYYY.MM.DD.N as numbers, so .10 follows .9.
const calverKey = (t) => (String(t).match(/^v(\d+)\.(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
const calverCmp = (a, b) => { const x = calverKey(a), y = calverKey(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
// `through` is the earliest release an entry can ship in (owner, 11/30/2026):
// main's checks can carry a merge past midnight EST into the next day's tag.
// The entry's release is the first one at or after it.
const releaseOf = (through, releaseTimes) => {
  if (!through || calverKey(through).length !== 4) return null;
  if (releaseTimes[through]) return through;
  return Object.keys(releaseTimes).filter((t) => calverKey(t).length === 4 && calverCmp(t, through) >= 0).sort(calverCmp)[0] || null;
};

// "Nov 24, 2026 · 11:44 PM EST": the release's own date and time, in the
// host's zone. Without a known release time, the entry's date alone.
const fmtWhen = (e, releaseTimes, timeZone) => {
  const tag = releaseOf(e.through, releaseTimes);
  const at = tag ? new Date(releaseTimes[tag]) : null;
  if (!at || !Number.isFinite(at.getTime())) return fmtDate(e.date);
  const opts = timeZone ? { timeZone } : {};
  const day = at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', ...opts });
  const time = at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short', ...opts });
  return day + ' · ' + time;
};

export function WhatsNewList({ entries = ENTRIES, releaseTimes = RELEASE_TIMES, timeZone }) {
  return (
    <div className="whats-new" data-whats-new-list>
      {entries.map((e, i) => (
        <section key={i} className="whats-new-entry">
          <div className="grounding">{fmtWhen(e, releaseTimes, timeZone)}</div>
          <h3>{e.headline}</h3>
          <ul>{e.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}

export function VersionAndWhatsNew({ build = BUILD, entries = ENTRIES }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="grounding build-line" data-build-line>
        <button type="button" className="whats-new-toggle" data-whats-new aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {buildLabel(build)} · <span className="whats-new-link">What’s new</span>
        </button>
      </p>
      {open && <WhatsNewList entries={entries} />}
    </>
  );
}

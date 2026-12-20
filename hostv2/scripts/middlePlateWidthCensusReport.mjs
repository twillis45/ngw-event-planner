// Builds review-artifacts/middle-plate-width-census/census.md + census.json from the per-viewport json the capture spec wrote.
// Pure measurement: it states what was found and flags disagreements; it asserts nothing.
import fs from 'node:fs';
import path from 'node:path';
const DIR = path.join(process.cwd(), 'review-artifacts', 'middle-plate-width-census');
const runs = fs.readdirSync(path.join(DIR, 'json')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(DIR, 'json', f), 'utf8')))
  .sort((a, b) => a.w - b.w || a.h - b.h || a.theme.localeCompare(b.theme));
// an early capture listed a place twice (rail and side menu both matched); keep one record per screen name
for (const r of runs) { const seen = new Set(); r.screens = r.screens.filter((x) => { const k = x.screen + '|' + x.kind; if (seen.has(k)) return false; seen.add(k); return true; }); }
const vp = (r) => `${r.w}x${r.h}`;
const layoutOf = (s) => !s.opened ? 'could not open' : (s.attrs.rail === '1' && s.attrs.shell === 'side' ? 'rail+stage' : `tabs(${s.attrs.bp})`);
const SHORT = { 'Date & time': 'Date', 'Guests & invite': 'Guests', 'Food, drinks & supplies': 'Food', 'Your money': 'Money', 'People you’re hiring': 'Hiring', 'Space, seats & helpers': 'Space & helpers', 'Who sits where': 'Seats', 'Your checklist': 'Checklist', 'Calls to make': 'Calls', 'What could go wrong': 'Risks', 'Travel & where everyone stays': 'Travel', 'Split the costs': 'Split', 'Make it yours': 'Make it yours', 'Share with family': 'Family', 'Co-hosts': 'Co-hosts', 'Feeling stuck?': 'Stuck?', 'You & settings': 'Settings', 'Ask No Guesswork': 'Ask', 'Venue': 'Venue' };
const nm = (n) => SHORT[n] || n.replace(/^Ask .*/, 'Ask').replace(/^The One-Event Pass.*/, 'One-Event Pass');
// what kind of surface the first plate is: a sheet (an overlay), a page, or a plate on the stage
const surfOf = (s) => !s.opened || !s.first ? 'none' : /sheet/.test(s.first.sel) ? 'sheet' : 'page/plate';
const cell = (s) => !s ? '–' : !s.opened ? 'n/o' : s.first ? String(Math.round(s.first.width)) : 'none';

const SUMMARY = `## Summary (written from the tables below; re-read them before quoting)

**Method.** 60 viewport x theme captures (22 requested sizes plus the straddles below; light AND dark at 390x844, 768x1024, 820x1180, 1024x768, 1180x820, 1280x720, 1440x900, 1920x1080; dark only elsewhere, so light is **untested** at the other 44 captures). Seed: the Wanda sample, clock 2026-11-24. "First plate" = the leftmost-then-topmost raised box >=240x100 outside the sidebar. The page's own token reads 470 at EVERY size (it is defined globally), so 470 is only a rule on the rail stage at 1280 and up; on tabs it is not a rule and is not scored.

**Breakpoints straddled (width, from the min/max-width rules in neu-panel-top.css, neu-vp-shell.css, styles.css):** 359/360, 380/381, 400/401, 430/431, 479/480, 539/540, 599/600, 639/640, 699/700, 743/744, 767/768, 959/960, 1023/1024, 1199/1200, 1279/1280, 1439/1440, 1535/1536, 1599/1600; heights 699/700 (1280) and 899/900 (1440). styles.css also holds max-widths 648, 680, 720, 820, 860, 1008, 1360, 1480 that look like element caps, not viewport switches; they were not straddled (**untested**).

**Layout switches (measured).** Below 1024 the shell is tabs (data-shell=new, data-rail=0; bp mobile to 767, tablet 768+). At exactly 1024 it becomes rail+stage (data-shell=side, data-rail=1). 1024x1366 (iPad Pro 12.9 portrait) is therefore the rail layout, identical to 1024x768. Nothing else flips between 1024 and 2560.

**One width? Where the rail is on and the window is 1440 or wider: yes for the screens the owner's ruling covers.** Venue, Food, Money, Seats, Checklist, Calendar, Risks, Space & helpers are all 470 at 1439/1440, 1536, 1600, 1920, 2560 (Food and Money also at 1280). Not 470, by design or by drift: Date 780 (all rail sizes from 1180), Guests 367 (every rail size), Next step 640, Your plan 492 to 732 and Hiring 502 to 622 and Calls 664 to 904 (all three keep growing with the window up to 1920, then stop), Settings 404, Make it yours 744, Stuck? 820, The Day 300.

**Between 1024 and 1439 the first plate is NOT one width.** 1280x720 and 1279: Venue, Seats, Checklist, Calendar, Risks, Space are 424 to 435 (an even share with the plate beside them), Food and Money 470; 1366: 467 (even share); 1199/1200: 395 to 403 with Food and Money held at 400; 1180: 385 to 393. At 1024x768 the same screens are 642 (Venue), 527 (Seats), 400 (Money, Food), 336 (Calendar), 315 (Checklist), 311 (Risks): the widest and narrowest first plate differ by 2x on a 3-column screen.

**Tabs (phones and the tall iPad): one rule, widths follow the window.** Inset is 16 to 20px at phone sizes and 32px at 640 to 959; the first plate is the window minus the insets (390: 358 on Venue, Guests, Food, Risks, Calls; 354 Seats; 350 Next step; 300 The Day), so it grows 327 to 398 from 359 to 430 and holds 398 from 430 to 600, then 576 at 640 (a second step at the 640 rule), 704 at 768, 756 at 820, 770 at 834, 895 at 959. Seats stays 527 from 640 to 767 and then jumps to 704 at 768 (the floor-plan layout drops). The left edge is not one number on a phone screen: 16 (most), 18 (Seats), 20 (Next step), 45 (a centered card).

**Surfaces that are not plates.** At 390 many screens draw no raised plate (Your plan, Money, Space, Checklist, Calendar, After, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass read "none"). At 768 to 960 Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings and One-Event Pass open as sheets (a different surface, 680 to 704 wide, sheet inset 44), not pages; Messages and After read "none" at every rail size (no raised plate found there, not measured further). Those are the screens a width rule cannot be checked on with this method.

**Other flags the numbers show.** (1) 1280x699: Next step and Your plan jump to 860 (the short-window layout), and 1280x720 gives 490 and 332 for the same two: the height rule moves the plate. (2) 1366x1024 Calls: plate left 364, top 44 against 372 and 32 on the other screens (a 12px offset in both directions). (3) 1180x820 light Calendar (looked at): the right plate's title "Your plan by date" runs under the "+ Add a date" button. (4) Light and dark agreed on every first-plate width at the eight sizes where both ran, except Hiring at 1180x820 (dark 389; light could not open that row, a rail row not visible in time). One screen could not be opened in the whole census (n/o).

**Looked at (screenshots, jpeg, in this folder):** 1024x768 dark Who sits where and Your money; 1180x820 dark Venue; 1180x820 light Calendar; 768x1024 dark Who sits where and Your money; 1366x1024 dark Who sits where and Calls to make. In each, the measured plate was the plate I would point to (Seats' 527 at 1024 is the "Who sits where" plate; Money's 400 is the middle column; Calls' 590 is the question card). Not looked at: the phone sizes, 1440 and 1920, and most light shots.

**Could not measure.** Light theme at the 44 dark-only captures; the guest-facing pages; any plate under 240x100; screens that draw their content without a raised box (read "none"); the first plate's contents (this is width only, not a pass/fail on any screen).
`;

let md = '# Middle-plate width census\n\nMeasured, not judged: the first top-level raised plate (>=240x100, outside the sidebar, leftmost then topmost) of every screen, per viewport and theme. `n/o` = could not open; `none` = opened, no raised plate found. Token = `--neu-mid-plate-max` (falls back to `--neu-sz-colMain`) read from the page.\n\n';
const out = { runs: [], matrix: {}, consistency: [] };
md += SUMMARY + '\n';
for (const r of runs) {
  md += `## ${vp(r)} ${r.theme}\n\n| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
  for (const s of r.screens) {
    md += s.opened ? `| ${nm(s.screen)} | ${layoutOf(s)} | ${s.first ? '`' + s.first.sel + '`' : 'none'} | ${s.first ? s.first.left : ''} | ${s.first ? s.first.top : ''} | ${s.first ? s.first.width : ''} | ${s.first ? s.first.right : ''} | ${s.gapSidebar ?? ''} | ${s.nextGap ?? ''} | ${s.stageW} | ${s.token} | ${s.second ? 'yes' : 'no'} |\n`
      : `| ${nm(s.screen)} | could not open: ${s.reason} | | | | | | | | | | |\n`;
  }
  md += '\n';
  out.runs.push(r);
}
// matrix: rows = screens (canonical names), columns = viewports; cell = dark width, flagged when light differs
const vps = [...new Set(runs.map(vp))].sort((a, b) => { const [aw, ah] = a.split('x').map(Number), [bw, bh] = b.split('x').map(Number); return aw - bw || ah - bh; });
const names = []; for (const r of runs) for (const s of r.screens) { const n = nm(s.screen); if (!names.includes(n)) names.push(n); }
const get = (v, theme, n) => { const r = runs.find((x) => vp(x) === v && x.theme === theme); return r && r.screens.find((s) => nm(s.screen) === n); };
md += '## Cross-viewport matrix (first-plate width, px)\n\nDark value; `a/b` = dark/light when the two differ; `*` after a number = light was not run at that size.\n\n| screen | ' + vps.join(' | ') + ' |\n|---|' + vps.map(() => '---').join('|') + '|\n';
for (const n of names) {
  md += `| ${n} | ` + vps.map((v) => {
    const d = get(v, 'dark', n), l = get(v, 'light', n); const dc = cell(d), lc = cell(l);
    out.matrix[n] = out.matrix[n] || {}; out.matrix[n][v] = { dark: dc, light: l ? lc : null };
    return l ? (dc === lc ? dc : `${dc}/${lc}`) : dc;
  }).join(' | ') + ' |\n';
}
md += '\n## Consistency (computed)\n\n';
const bothV = vps.filter((v) => runs.some((r) => vp(r) === v && r.theme === 'light'));
md += `Light and dark run at: ${bothV.join(', ')}. Light/dark disagreements: `;
const disag = []; for (const v of bothV) for (const n of names) { const d = get(v, 'dark', n), l = get(v, 'light', n); if (d && l && cell(d) !== cell(l)) disag.push(`${n}@${v} ${cell(d)}/${cell(l)}`); }
md += (disag.length ? disag.join('; ') : 'none') + '.\n\n| viewport | layout | token | distinct first-plate widths (screens) | distinct left edges | screens not equal to token (rail only; on tabs the token does not apply) | screens on a different surface than the majority (sheet vs page) | could not open |\n|---|---|---|---|---|---|---|---|\n';
for (const v of vps) {
  const r = runs.find((x) => vp(x) === v && x.theme === 'dark'); if (!r) continue;
  const op = r.screens.filter((s) => s.opened && s.first); const tok = op.length ? op[0].token : 0;
  const byW = {}; for (const s of op) (byW[Math.round(s.first.width)] ||= []).push(nm(s.screen));
  const lay = {}; for (const s of r.screens) (lay[layoutOf(s)] ||= []).push(nm(s.screen));
  const maj = Object.entries(lay).filter(([k]) => k !== 'could not open').sort((a, b) => b[1].length - a[1].length)[0];
  const odd = Object.entries(lay).filter(([k]) => k !== 'could not open' && maj && k !== maj[0]).map(([k, a]) => `${k}: ${a.join(', ')}`);
  const rail = r.screens.some((s) => s.opened && s.attrs.rail === '1' && s.attrs.shell === 'side');
  const insets = [...new Set(op.map((s) => Math.round(s.first.left)))].sort((a, b) => a - b);
  const surf = {}; for (const s of r.screens) (surf[surfOf(s)] ||= []).push(nm(s.screen));
  const smaj = Object.entries(surf).filter(([k]) => k !== 'none').sort((a, b) => b[1].length - a[1].length)[0];
  const sOdd = Object.entries(surf).filter(([k]) => smaj && k !== smaj[0]).map(([k, a]) => `${k}: ${a.join(', ')}`);
  const ne = op.filter((s) => Math.abs(s.first.width - tok) > 1).map((s) => `${nm(s.screen)} ${Math.round(s.first.width)}`);
  const no = r.screens.filter((s) => !s.opened).map((s) => nm(s.screen));
  out.consistency.push({ viewport: v, token: tok, rail, leftEdges: insets, surfaceOdd: sOdd, distinct: Object.keys(byW).map(Number), notToken: ne, oddLayouts: odd, couldNotOpen: no });
  md += `| ${v} | ${Object.keys(lay).filter((k) => k !== 'could not open').join(', ')} | ${tok} | ${Object.entries(byW).sort((a, b) => a[0] - b[0]).map(([w, a]) => `${w} (${a.length})`).join(', ')} | ${insets.join(', ')} | ${!rail ? 'n/a' : ne.length ? ne.join(', ') : 'none'} | ${sOdd.length ? sOdd.join(' / ') : 'none'} | ${no.join(', ') || 'none'} |\n`;
}
fs.writeFileSync(path.join(DIR, 'census.md'), md); fs.writeFileSync(path.join(DIR, 'census.json'), JSON.stringify(out, null, 1));
console.log('wrote census.md,', runs.length, 'runs');

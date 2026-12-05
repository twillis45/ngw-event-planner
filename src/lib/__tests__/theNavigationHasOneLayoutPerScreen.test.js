// ─── ONE NAVIGATION LAYOUT PER SCREEN (owner rulings, 11/23/2026) ────────────
//
// The navigation package: which chrome a screen carries is one decision, read
// once (navLayout), so the shell and the stylesheet cannot disagree.
//
//   'pill'      a phone (elegant mode): the tall header, the progress on top,
//               and a bottom pill (Create · Plan · The Day · After | All
//               sections · Search). No ☰, no floating NEXT bar.
//   'bar'       a portrait tablet 640–1023 wide: today's tall mode, the
//               docked bottom bar, no rail.
//   'tall-rail' a portrait tablet at least 1024 wide (the 12.9"/13"): the tall
//               board with the landscape rail always up, and no bottom bar.
//   'rail'      landscape tablets and desktops: unchanged.
//   'short-rail' a phone held sideways, 640–1023 wide and wider than tall
//               (owner, 12/4/2026: "Yes", option A): the side list and a pane.
//   'menu'      the escape hatches only: the ?elegant=0 fallback below the
//               rail band, and the localhost ?stage=phone silhouette.
//
// EVERY LAYOUT WEARS THE NEW SHELL (owner, 12/4/2026). A sideways phone used to
// fall through to 'menu' and get the old board, the one screen What's New's
// "four tabs along the bottom" did not describe. shellFor() is the one map from
// a layout to its shell; the sweep below walks every geometry and fails if any
// of them lands on no shell.
import { navLayout, isTallRail, showsRail, shellFor, NAV_LAYOUTS } from '../responsiveSurface';

describe('navLayout', () => {
  test.each([
    // bp, portrait, elegant, want
    ['mobile', true, true, 'pill'],
    ['mobile', false, true, 'pill'],        // a phone on its side is still a phone
    ['tablet', true, true, 'bar'],          // 768x1024, 834x1194
    ['tablet-land', true, true, 'tall-rail'], // 1024x1366
    ['tablet-land', false, true, 'rail'],   // 1366x1024, 1024x768
    ['tablet', false, true, 'short-rail'],  // a phone held sideways: 860x430, 932x430, 740x360, 667x375
    ['desktop', false, true, 'rail'],
    ['desktop', true, true, 'rail'],        // a tall desktop window is a desktop
    ['mobile', true, false, 'menu'],        // ?elegant=0 keeps its own chrome
    ['tablet', true, false, 'menu'],
    ['tablet-land', true, false, 'rail'],
  ])('%s portrait=%s elegant=%s -> %s', (bp, portrait, elegant, want) => {
    expect(navLayout({ bp, portrait, elegant })).toBe(want);
  });

  test('the tall rail is the rail: showsRail agrees with navLayout everywhere', () => {
    for (const bp of ['mobile', 'tablet', 'tablet-land', 'desktop']) {
      for (const portrait of [true, false]) {
        const layout = navLayout({ bp, portrait, elegant: true });
        // The rail is up wherever the side list is; the shell says which.
        const shell = shellFor(layout);
        expect(showsRail({ bp, portrait, stage: 'plan', shell })).toBe(shell === 'side');
        // Without the new shell (?shell=old) a sideways phone keeps no rail.
        expect(showsRail({ bp, portrait, stage: 'plan' })).toBe(layout === 'rail' || layout === 'tall-rail');
        expect(isTallRail({ bp, portrait })).toBe(layout === 'tall-rail');
      }
    }
  });
});

describe('every layout wears the new shell (owner, 12/4/2026)', () => {
  const BPS = ['mobile', 'tablet', 'tablet-land', 'desktop'];

  test('every geometry maps to a shell: none leaves data-shell unset', () => {
    for (const bp of BPS) {
      for (const portrait of [true, false]) {
        const layout = navLayout({ bp, portrait, elegant: true });
        expect([bp, portrait, layout, shellFor(layout)]).toEqual([bp, portrait, layout, expect.stringMatching(/^(new|side|pane)$/)]);
      }
    }
  });

  test('every layout the shell can be in has a shell, except the escape hatch', () => {
    // A new value added to navLayout without a shell fails here.
    for (const layout of NAV_LAYOUTS) {
      if (layout === 'menu') expect(shellFor(layout)).toBeNull();
      else expect([layout, shellFor(layout)]).toEqual([layout, expect.stringMatching(/^(new|side|pane)$/)]);
    }
  });

  test("'menu' is only the escape hatches: ?elegant=0 below the rail band", () => {
    for (const bp of BPS) {
      for (const portrait of [true, false]) {
        if (navLayout({ bp, portrait, elegant: true }) === 'menu') throw new Error(`${bp} portrait=${portrait} fell to menu`);
      }
    }
    expect(navLayout({ bp: 'tablet', portrait: false, elegant: false })).toBe('menu');
  });

  test('a phone held sideways gets the side list, the way an iPad on its side does', () => {
    expect(shellFor(navLayout({ bp: 'tablet', portrait: false }))).toBe('side');
    expect(shellFor(navLayout({ bp: 'tablet-land', portrait: false }))).toBe('side');
    expect(shellFor(navLayout({ bp: 'mobile', portrait: true }))).toBe('new');
    expect(shellFor(navLayout({ bp: 'tablet', portrait: true }))).toBe('pane');
  });
});

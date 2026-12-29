import { isWideBp, bpOf, readLayoutWidth, readPortrait } from './viewport';
// ─── responsiveSurface — which shell composition a surface gets ──────────────
//
// Phase 5G-C1. The C1 acceptance path spans TWO host experiences — "where the
// event stands" and "what NGW recommends and why" — so exactly two surfaces opt
// out of the fixed phone stage at laptop and above. Everything else keeps it.
//
// WHY THIS IS A FUNCTION AND NOT AN INLINE CONDITION. Layout policy scattered
// through JSX cannot be pinned by a test, and the failure mode is silent: a sheet
// starts widening because someone matched on a heading or a child count. The mode
// is derived ONLY from explicit surface identity (stage + sheet). Never from
// headings, DOM children, visible copy, presence of the ice card, or component
// order.
//
// SCOPE, ruled 2026-08-02:
//   command            plan stage, no sheet     -> orientation + segmented readiness
//   food-recommendation plan stage, food sheet  -> ice recommendation detail
//   legacy             everything else          -> unchanged phone stage + --fit
//
// Guests, Vendors, Budget and every other sheet stay legacy on purpose. They are
// documented responsive debt, not silently stretched surfaces.

// SCOPE EXTENDED 2026-08-07 — the `data` mode.
//
// Measured before extending: 38 sheet kinds + 7 stages = 45 surfaces, of which
// exactly 2 had a desktop layout. The other 43 rendered as a 393x852 phone
// silhouette on a 1440px screen. The host's ruling is that desktop and wide
// "can't be just a larger version of a mobile viewport", so the debt this file
// documents is now being paid down — through this function, by explicit surface
// identity, which is the mechanism it was built to allow.
//
// WHICH SURFACES, and why not all 38 at once. UX_03 already names the tier that
// should use width: "data — dense tables & boards that should USE width (Budget
// · Guests · triage)". Those are surfaces whose content is a LIST WITH COLUMNS,
// so width buys real density rather than longer lines. Every other sheet is a
// single decision or a form, where extra width buys nothing and costs measure —
// widening those would produce exactly the "silently stretched surfaces" this
// module was written to prevent. They stay legacy, still documented debt.
export const SURFACE_MODES = Object.freeze(['command', 'food-recommendation', 'data', 'legacy']);

/** The shell class for each mode. `legacy` adds nothing — it is the existing stage. */
export const SURFACE_CLASS = Object.freeze({
  command: 'stagewrap--responsive-command',
  'food-recommendation': 'stagewrap--responsive-food',
  data: 'stagewrap--responsive-data',
  legacy: '',
});

/** The dense-data sheets, per UX_03's `data` measure tier. Explicit identity only.
 *
 * EXTENDED 2026-08-07 from [budget, guests] to every sheet whose body is a
 * REPEATED ROW LIST — the shape where width buys density instead of longer
 * lines. Verified against the JSX rather than guessed from names: these render
 * `.brow` / `.later-row` / `.frow` lists, which is what the two-column
 * composition is built around.
 *
 * Safe by construction if a sheet turns out to be thinner than expected: column
 * one is capped at 420px, close to the phone's own 393, so a sheet with no rows
 * degrades to a normal-measure single column rather than 1360px of blown-out
 * prose. That cap is why extending this list is not a risk.
 *
 * Still NOT here, still deliberate debt: single-decision sheets and forms
 * (ask, date, settings, qr, pass, help, meaning, thanks...). Width buys them
 * nothing and costs them measure. */
export const DATA_SHEETS = Object.freeze([
  'budget', 'guests', 'vendors', 'tasks', 'risks', 'decisions', 'seating', 'supplies',
  // EVERY SECTION ON THE RAIL, NOT EIGHT OF THEM (host, 2026-08-21, driven at
  // 1920 section by section). This list decided the FRAME width: the eight
  // above took the data measure (1580 at wide) and everything else fell to
  // `legacy` (1500), so walking the rail moved the whole app 80px sideways —
  // "it shifts as we go down the list of sections". The sheets added here are
  // the rest of the rail's doors; they are sections like any other and there
  // was never a reason for them to be narrower, only an omission.
  'space', 'helpers', 'meaning', 'ask', 'pass', 'settings', 'lodging', 'air', 'ground',
  'costshare', 'rain', 'crabs', 'thanks', 'sweep', 'about-place',
]);

/**
 * responsiveSurfaceMode({ stage, sheet }) -> 'command' | 'food-recommendation' | 'legacy'
 *
 * `sheet` is the open sheet's kind, or null/undefined when none is open.
 */
/**
 * `?stage=phone` — force the phone silhouette at any window size. LOCAL ONLY.
 *
 * WHY THIS EXISTS. The shell picks its shape from the WINDOW, not from any setting:
 * at >=1280x700 the command and food surfaces deliberately opt out of the 393x852
 * silhouette into a real desktop canvas. So a laptop browser can never show you the
 * phone — and Chrome will not resize below ~614px either, so there was no way to
 * demo the mobile composition in the browser you already have open. Reported four
 * times as "the demo is not mobile". `npm run device -- mobile` solves it with a
 * real device profile; this solves it in the tab you are already looking at.
 *
 * GATED ON LOCALHOST, not on a bundler DEV flag: `import.meta.env` is Vite-only and
 * this module is also compiled by CRA's babel, where it would be a build hazard.
 * Hostname is the signal both bundlers and jest agree on, and the deployed site is
 * not localhost, so this cannot change production behaviour.
 *
 * `loc` is injectable so this is testable without touching global location.
 */
export function phoneStageForced(loc) {
  const l = loc || (typeof window !== 'undefined' ? window.location : null);
  if (!l) return false;
  const host = String(l.hostname || '');
  const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  if (!isLocal) return false;
  return /(?:^|[?&])stage=phone(?:&|$)/.test(String(l.search || ''));
}

export function responsiveSurfaceMode(state) {
  // The forced phone stage returns LEGACY for every surface, which is exactly what
  // the phone silhouette is — so this reuses the existing path rather than adding a
  // fourth mode, and `optsOutOfFit` follows automatically (both read this function).
  // That matters: without --fit the 393x852 frame would not be scaled to fit the
  // window, which is half of what makes it read as a phone.
  if (phoneStageForced()) return 'legacy';
  // `state || {}` rather than a default parameter: a default only covers
  // `undefined`, so destructuring a NULL state threw. The shell passes state
  // straight through, and layout policy must never be the thing that crashes a
  // render — an unrecognised or absent state falls back to the phone stage.
  const { stage, sheet } = (state || {});
  if (stage === 'plan' && !sheet) return 'command';
  if (stage === 'plan' && sheet === 'food') return 'food-recommendation';
  if (stage === 'plan' && DATA_SHEETS.includes(sheet)) return 'data';
  return 'legacy';
}

/** The className to put on .stagewrap for this surface. '' for legacy. */
export function stagewrapClass(state) {
  return SURFACE_CLASS[responsiveSurfaceMode(state)] || '';
}

/**
 * showsRail({ bp, stage, sheet }) -> boolean — is the persistent section rail up?
 *
 * VIEWPORT_PORT_RULING step 3. UX_03 hangs the whole rail/hamburger decision on
 * one flag: `isWide` means the sidebar is visible, below it navigation collapses
 * to the hamburger (which this shell already has — the eyebrow IS the menu).
 *
 * THE TRAP THIS FUNCTION EXISTS TO AVOID, and it has already been paid for once:
 * the breakpoint is NOT a width test. At >=1280 the stage is a fixed 393x852
 * phone silhouette for every surface EXCEPT command / food / data. Rules keyed on
 * `data-bp="desktop"` alone shipped 3- and 4-column grids INSIDE that phone —
 * measured at 104.3px tracks at 1440 and 73.25px at 1920, with the event name
 * truncated to two letters. A rail hung off the breakpoint would reproduce that
 * exactly: 200px of navigation nailed to the side of a 393px phone.
 *
 * FIRST VERSION GATED DESKTOP ON optsOutOfFit() AND THE HOST REJECTED IT, for
 * a reason worth keeping: it made the rail appear and vanish as you navigated.
 * Opening "You & your account" at 1920 dropped a 1500px canvas to a 393px phone
 * with 80% dead space and no navigation — measured. A rail that leaves when you
 * use it is not persistent navigation, it is a surprise.
 *
 * So the answer was never to withhold the rail on those surfaces; it was to
 * stop those surfaces being phones while a rail is up. The stylesheet takes
 * [data-rail="1"] as "this is a real canvas" and drops the silhouette for it —
 * the content keeps its measure inside that canvas rather than being stretched,
 * which is the distinction responsiveSurface was written to protect.
 *
 * The breakpoint trap this function documents is unchanged and still live: the
 * .navrows density rules must stay gated on the SURFACE classes, because they
 * ask "how much width does this content have", which is a different question
 * from "is navigation up".
 */
export function showsRail(state) {
  const { bp, shell } = (state || {});
  // The forced phone stage is a phone in every respect, including its navigation.
  if (phoneStageForced()) return false;
  // The side shell IS the rail's column (?shell=new; owner 11/29/2026, and for
  // a phone held sideways 12/4/2026): wherever the shell is 'side', the side
  // list is up. Without the new shell a sideways phone keeps no rail.
  if (shell === 'side') return true;
  // A TALL TABLET (owner, 11/22/2026) had no rail: its navigation was the
  // docked bottom bar. Owner ruling 8, 11/23/2026: the 12.9"/13" held upright
  // (1024 wide, the tablet-land band) gets the rail back, always visible, and
  // loses the bar (isTallRail). The 768–1023 portrait tablets keep the bar.
  if (isTallTablet(state)) return isTallRail(state);
  return isWideBp(bp);   // the ONE definition, from viewport.js
}

/**
 * isTallRail({ bp, portrait }) -> boolean — the 12.9"/13" iPad held upright.
 *
 * Owner ruling 8, 11/23/2026: a portrait tablet whose layout width is at least
 * 1024 (the tablet-land band) keeps the tall board and an always-visible left
 * menu, the landscape rail, and has no bottom bar.
 */
export function isTallRail(state) {
  const { bp } = (state || {});
  return isTallTablet(state) && bp === 'tablet-land';
}

/**
 * navLayout({ bp, portrait, elegant }) -> 'pill' | 'bar' | 'tall-rail' | 'rail' | 'short-rail' | 'menu'
 *
 * The navigation package (owner rulings, 11/23/2026), decided once:
 *   pill      a phone in elegant mode: the tall header, progress on top, and a
 *             bottom pill (the phases, then All sections and Search). No ☰.
 *   bar       a portrait tablet 640–1023: the docked bottom bar.
 *   tall-rail a portrait tablet from 1024: the tall board with the rail.
 *   rail      landscape tablets and desktops (unchanged).
 *   short-rail a phone held sideways, 640–1023 wide (owner, 12/4/2026): the
 *             side list and one pane.
 *   menu      the ☰ menu: the ?elegant=0 fallback below the rail band, and
 *             the localhost ?stage=phone silhouette.
 * `elegant` defaults to true, the shell's default since 7/21.
 */
export function navLayout(state) {
  const { bp, portrait, elegant = true } = (state || {});
  // The shell reads portrait only in elegant mode (?elegant=0 keeps v2 chrome).
  const st = { bp, portrait: !!elegant && portrait === true };
  if (showsRail(st)) return isTallRail(st) ? 'tall-rail' : 'rail';
  if (!elegant) return 'menu';
  if (isTallTablet(st)) return 'bar';
  if (phoneStageForced()) return 'menu';
  if (bp === 'mobile') return 'pill';
  // A PHONE HELD SIDEWAYS (owner, 12/4/2026, option A): 640–1023 wide and
  // wider than tall. It was 'menu', which has no shell, so it opened on the old
  // board. Wide but short, it gets the iPad's side list beside one pane.
  if (bp === 'tablet') return 'short-rail';
  return 'menu';
}

/** Every value navLayout() can return. */
export const NAV_LAYOUTS = Object.freeze(['pill', 'bar', 'tall-rail', 'rail', 'short-rail', 'menu']);

const SHELL_OF = Object.freeze({ pill: 'new', bar: 'pane', 'tall-rail': 'side', rail: 'side', 'short-rail': 'side', menu: null });

/**
 * shellFor(layout) -> 'new' | 'side' | 'pane' | null — which new-shell layout a
 * navigation layout wears (data-shell). The one map, so geometry decides the
 * shell for every screen and no layout can be left without one by accident
 * (owner, 12/4/2026). null only for 'menu', the escape hatches (?elegant=0
 * below the rail band, the localhost ?stage=phone silhouette); ?shell=old is
 * the shell's own switch and is read by the shell, not here.
 */
export function shellFor(layout) {
  return SHELL_OF[layout] === undefined ? null : SHELL_OF[layout];
}

/**
 * isTallTablet({ bp, portrait }) -> boolean — the tall-iPad mode.
 *
 * Owner ruling 11/22/2026 (the tall-iPad package): a tablet band (640–1279)
 * held in portrait gets the full-width board, the header-as-switcher, the
 * progress ribbon and a docked bottom bar, and no left rail. Landscape tablets
 * and desktops keep today's layout, rail included. Phones are unchanged.
 * `bp` comes from useBreakpoint() and `portrait` from usePortrait(), both read
 * from matchMedia (#236), so this cannot disagree with the stylesheet.
 */
export function isTallTablet(state) {
  const { bp, portrait } = (state || {});
  if (phoneStageForced()) return false;
  return (bp === 'tablet' || bp === 'tablet-land') && portrait === true;
}

/** The one reader, from the engine directly: band by matchMedia, shape by matchMedia. */
export function readTallTablet() {
  return isTallTablet({ bp: bpOf(readLayoutWidth()), portrait: readPortrait() });
}

/**
 * Does this surface opt out of the fixed-stage --fit transform at >=1280px?
 *
 * Both responsive modes do. A two-column composition must not also be uniformly
 * scaled: scaling and reflow solve different problems, and doing both gives fuzzy
 * text, wrong hit areas and misleading breakpoints.
 */
export function optsOutOfFit(state) {
  return responsiveSurfaceMode(state) !== 'legacy';
}

// A BAR PINNED OVER A PAGE'S ROWS MUST NOT COVER THE ROW THE KEYBOARD IS ON (WCAG 2.4.11 Focus Not Obscured; theMorningIsRebuilt, owner standard "fix the class").
// What a bottom-pinned bar covers is its height, its gap above the edge and the scroller's own bottom padding (a sticky edge is measured from inside it): CSS cannot
// know the height (words wrap), so each such bar registers here with `ref={coveredByBar}`. The sum is published as --covered-by-bar on the bar's parent, which is
// marked [data-covered]; styles.css gives every focusable in a [data-covered] page that scroll-margin-bottom, so Tab scrolls a row clear of the bar.
// Registered today (four bars, each with a cell in e2e/aPinnedBarNeverCoversFocus.spec.mjs): the morning's lit key, the Flights Keep bar, the Flights compare sheet, After's one button.
// NOT registered yet (follow-up): `.create-submitbar` (styles.css ~7732; CreatePage already scrolls its own editor clear with revealAboveBar), `.reveal-stage .actions-row` (neu-reveal.css ~84), the rail's sticky action row (neu-vp-shell.css ~265).
// A bar that is not pinned to the bottom right now (a panel that is a side column from 1024) covers nothing: 0.
const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

export function coveredByBar(bar) {
  if (!bar || !bar.parentElement) return undefined;
  const page = bar.parentElement;
  let sc = page.parentElement;
  while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
  page.setAttribute('data-covered', '');
  bar.setAttribute('data-covers-bar', '');
  const put = () => {
    const c = getComputedStyle(bar);
    const pinned = c.position === 'sticky' && c.bottom !== 'auto';
    page.style.setProperty('--covered-by-bar', pinned ? (bar.offsetHeight + px(c.bottom) + (sc ? px(getComputedStyle(sc).paddingBottom) : 0)) + 'px' : '0px');
  };
  put();
  if (typeof ResizeObserver === 'undefined') return () => { page.style.removeProperty('--covered-by-bar'); };
  const ro = new ResizeObserver(put);
  ro.observe(bar);
  if (sc) ro.observe(sc);
  return () => { ro.disconnect(); page.style.removeProperty('--covered-by-bar'); page.removeAttribute('data-covered'); bar.removeAttribute('data-covers-bar'); };
}

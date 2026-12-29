// ─── TURNING THE PHONE KEEPS HER PLACE ───
// The scroller keeps its pixel offset through a turn, but the two layouts are different heights: sideways the control she was on could
// land above the screen, and the turn back could leave the page somewhere else. So a turn (the width changes and the screen goes between
// tall and wide; a keyboard changes only the height) brings the focused control (or the screen's key) into sight, and the turn back puts the page where it was,
// unless she scrolled in between.
const SCREEN_KEY = '.escreen.on [data-budget-plan], .escreen.on .neu-bd-save, .escreen.on .neu-af-cta';

export function keepPlaceOnTurn(app, win = window) {
  let width = win.innerWidth; let tall = win.innerHeight >= width;
  let at = app.scrollTop; let before = null; let shown = null; let raf = 0;
  const onScroll = () => { if (win.innerWidth === width) at = app.scrollTop; };
  const settle = (run) => { win.cancelAnimationFrame(raf); raf = win.requestAnimationFrame(() => { raf = win.requestAnimationFrame(run); }); };
  const showFocused = () => {
    const f = app.ownerDocument.activeElement;
    const el = f && f !== app && app.contains(f) ? f : app.querySelector(SCREEN_KEY);   // a disabled key holds no focus: the screen's own key
    if (el) {
      const r = el.getBoundingClientRect(); const a = app.getBoundingClientRect();
      if (r.top < a.top || r.bottom > Math.min(a.bottom, win.innerHeight)) app.scrollTop += r.top - a.top - (a.height - r.height) / 2;
    }
  };
  const onResize = () => {
    const w = win.innerWidth; const t = win.innerHeight >= w;
    const turned = w !== width && t !== tall;
    width = w; tall = t;
    if (!turned) return;
    // BOTH WAYS (iPad walk, 12/28/2026: started sideways, the place was lost). Every turn remembers the place she is leaving;
    // the turn back puts her there, unless she scrolled in between. A turn back before this one has settled (two frames, a second or
    // more on a busy device) has nothing of hers in between: the place she left still stands.
    const back = before !== null && (shown === null || Math.abs(at - shown) <= 1) ? before : null;
    before = at; shown = null;
    settle(() => {
      if (back !== null) app.scrollTop = back;
      else if (!t) showFocused();
      shown = at = app.scrollTop;
    });
  };
  app.addEventListener('scroll', onScroll, { passive: true });
  win.addEventListener('resize', onResize);
  return () => { win.cancelAnimationFrame(raf); app.removeEventListener('scroll', onScroll); win.removeEventListener('resize', onResize); };
}

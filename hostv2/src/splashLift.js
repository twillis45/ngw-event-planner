// ─── THE COVER LIFTS AND THE DOT DROPS TO THE LIGHT (owner 12/26/2026) ──────────────────────────────────────────
// The one owner of the splash's way out: the cover, the dot, and the first screen's order (the days left are there as the
// cover moves; the one thing and the key come in behind the dot). Times and easing are neuTokens.json's.
import tokens from './neuTokens.json';

const { dur, ease } = tokens.motion, S = tokens.splash;
// Where the dot lands, first one on screen wins: the calm entry's key, the no-date key. (No cover on the day: splashDue.js.)
const LANDINGS = [
  { at: '[data-neu-calm-go] .neu-led' },
  { at: '[data-pick-day]', ledBeforeWords: true },
];
const LATER = '.neu-calm-parts, .neu-calm-ask, .neu-calm-foot, .neu-calm-side';

const center = (r) => [r.left + r.width / 2, r.top + r.height / 2];
// A key whose light is drawn as its ::before has no element to measure: read it from the words beside it.
const lightBeforeWords = (key) => {
  const range = document.createRange(); range.selectNodeContents(key);
  const words = range.getBoundingClientRect(), b = key.getBoundingClientRect();
  const led = getComputedStyle(key, '::before');
  const size = parseFloat(led.width) || 0;
  if (!size || led.content === 'none') return null;
  const gap = (parseFloat(getComputedStyle(key).columnGap) || 0) + (parseFloat(led.marginRight) || 0);
  return { left: words.left - gap - size, top: b.top + (b.height - size) / 2, width: size, height: size };
};
// An entrance still playing on the landing's card (it starts as the splash leaves 'up', under the cover) is finished first, so
// the dot is aimed at where the light will be, not where it is passing through.
const settle = (el) => {
  for (const a of document.getAnimations()) {
    const t = a.effect && a.effect.target;
    if (t && t.contains(el) && Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish();
  }
};
const landing = () => {
  for (const l of LANDINGS) for (const el of document.querySelectorAll(l.at)) {
    settle(el);
    const r = l.ledBeforeWords ? lightBeforeWords(el) : el.getBoundingClientRect();
    if (r && r.width && r.top >= 0 && r.top + r.height <= window.innerHeight && r.left >= 0 && r.left + r.width <= window.innerWidth) return { r, el: l.ledBeforeWords ? null : el };
  }
  return null;
};

// Returns a cleanup. `quick` is a skip by tap or key. The app under the splash is inert until onDone, so a lift that fails (a
// browser without one of these calls) ends the splash at once instead of taking the app down with it.
export function liftSplash(root, { quick = false, onDone }) {
  const running = [], restore = [];
  const undo = () => { running.forEach((a) => a.cancel()); restore.forEach((f) => f()); };
  try { return lift(root, { quick, onDone, running, restore, undo }); } catch { undo(); onDone(); return () => {}; }
}

function lift(root, { quick, onDone, running, restore, undo }) {
  const lid = root && root.querySelector('.splash-lid');
  if (!lid || !lid.animate) { onDone(); return () => {}; }
  let reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* motion on */ }
  const run = (el, frames, opts) => { const a = el.animate(frames, opts); running.push(a); return a; };
  let main;
  if (reduced) {
    main = run(lid, [{ opacity: 1 }, { opacity: 0 }], { duration: dur.splashFade, fill: 'forwards' });
  } else {
    const ms = quick ? dur.pageFlip : dur.coverLift, easing = quick ? ease.out : ease.inOut;
    const from = root.querySelector('.splash-dot'), target = landing(), fly = root.querySelector('.splash-fly');
    if (from && target && fly) {
      const e = from.getBoundingClientRect(), r = target.r, f = root.getBoundingClientRect();
      const [ex, ey] = center(e), [rx, ry] = center(r), dx = ex - rx, dy = ey - ry, z = e.width / r.width;
      Object.assign(fly.style, { display: 'block', left: (r.left - f.left) + 'px', top: (r.top - f.top) + 'px', width: r.width + 'px', height: r.height + 'px' });
      from.style.visibility = 'hidden';
      if (target.el) { target.el.style.visibility = 'hidden'; restore.push(() => { target.el.style.visibility = ''; }); }
      // sideways first, then down
      const n = S.arc.frames;
      run(fly, Array.from({ length: n }, (_, k) => {
        const u = k / (n - 1), v = Math.min(1, u / S.arc.sideways), x = 1 - v * v * (3 - 2 * v);
        return { offset: u, transform: `translate(${dx * x}px, ${dy * (1 - u)}px) scale(${1 + (z - 1) * (1 - u)})` };
      }), { duration: ms, easing, fill: 'forwards' });
    }
    for (const el of root.querySelectorAll('.splash-tag')) run(el, [{ opacity: 1 }, { opacity: 0 }], { duration: dur.press, fill: 'forwards' });
    for (const el of document.querySelectorAll(LATER)) run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: dur.settle, delay: ms / 2, easing: ease.out, fill: 'backwards' });
    main = run(lid, [{ transform: 'translateY(0)' }, { transform: `translateY(calc(-100% - ${S.cover.past}px))` }], { duration: ms, easing, fill: 'forwards' });
  }
  let over = false;
  const done = () => { if (over) return; over = true; restore.forEach((f) => f()); onDone(); };
  main.onfinish = done;
  // A backstop: a page that is hidden, or a cover whose element was replaced, may never report the finish, and the app under
  // the splash is inert until it is gone.
  const backstop = setTimeout(done, main.effect.getTiming().duration + dur.bloom);
  return () => { clearTimeout(backstop); main.onfinish = null; undo(); };
}

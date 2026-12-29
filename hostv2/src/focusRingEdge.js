// ─── THE LIGHT RING'S FINE EDGE (owner 12/28/2026, handoff/2026-12-28/owner/RING-edge) ───
// The ring keeps the one blue (--neu-c-focus-ring). Light theme adds a 1px --neu-c-focus-edge just outside it, so the ring can be seen (the blue alone
// is under 3:1 on the light plate). Done here because CSS cannot add a shadow to a control without replacing the control's own shadow:
//   a key or a row   the CSS outline becomes the 1px edge, and the blue is a shadow inside it (inset where the ring was inset), over the control's own shadows
//   a field, a field's wrapper, a landed control [data-landed], a control holding a picture   the outline stays blue (the field and landing gates
//                    read it, and a picture would cover an inset shadow); the edge is a 1px shadow just outside it
// Dark has no edge token, so nothing here runs in dark.
const saved = new Map();   // element -> its own inline values

const channels = (s) => {
  const v = String(s).trim();
  if (v[0] === '#') return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  return (v.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
};
const same = (a, b) => { const x = channels(a), y = channels(b); return x.length === 3 && y.length === 3 && x.every((c, i) => Math.abs(c - y[i]) < 2); };

const groundOf = (el) => {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const c = getComputedStyle(p).backgroundColor, m = c.match(/[\d.]+/g);
    if (m && (m.length < 4 || Number(m[3]) === 1)) return c;
  }
  return 'var(--neu-c-page)';
};

const edge = (el, ring, keep) => {
  if (saved.has(el)) return true;
  const cs = getComputedStyle(el);
  const w = parseFloat(cs.outlineWidth), o = parseFloat(cs.outlineOffset);
  if (cs.outlineStyle === 'none' || !(w > 0) || !same(cs.outlineColor, ring)) return false;
  const own = cs.boxShadow === 'none' ? [] : [cs.boxShadow];
  const EDGE = 'var(--neu-c-focus-edge, var(--neu-c-focus-ring))', RING = 'var(--neu-c-focus-ring)';
  const reach = Math.max(o + w, 0);   // how far the ring stands outside the box
  const gap = o > 0 ? [`0 0 0 ${o}px ${groundOf(el)}`] : [];
  const set = {};
  if (keep || el.matches('input, textarea, select, [data-landed]') || el.querySelector('img, video, canvas')) set['box-shadow'] = [...gap, `0 0 0 ${reach + 1}px ${EDGE}`, ...own];
  else {
    set.outline = [`1px solid ${EDGE}`];
    set['outline-offset'] = [`${reach}px`];
    set['box-shadow'] = [...gap, ...(reach > 0 ? [`0 0 0 ${reach}px ${RING}`] : []), ...(o < 0 ? [`inset 0 0 0 ${-o}px ${RING}`] : []), ...own];
  }
  saved.set(el, Object.keys(set).map((k) => [k, el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]));
  for (const [k, v] of Object.entries(set)) el.style.setProperty(k, v.join(', '), 'important');
  return true;
};

const restore = () => {
  for (const [el, was] of saved) for (const [k, v, pr] of was) { if (v) el.style.setProperty(k, v, pr); else el.style.removeProperty(k); }
  saved.clear();
};

// The focused control, the wrapper that wears its ring (:focus-within), or a part inside it (a token's disc).
const draw = (target) => {
  if (document.activeElement !== target) return;
  const root = getComputedStyle(document.documentElement);
  if (!root.getPropertyValue('--neu-c-focus-edge').trim()) return;
  const ring = root.getPropertyValue('--neu-c-focus-ring').trim();
  let found = false;
  for (let n = target, d = 0; n && n !== document.body && d < 5; n = n.parentElement, d++) if (edge(n, ring, n !== target)) found = true;
  if (!found) for (const n of [...target.querySelectorAll('*')].slice(0, 40)) edge(n, ring);
};

export const watchFocusRingEdge = () => {
  if (typeof document === 'undefined') return;
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    restore();
    if (!t || !t.style) return;
    draw(t);
    // a control that eases its outline in is not yet the ring's colour at focus time
    if (!saved.size) setTimeout(() => draw(t), 150);
  });
  document.addEventListener('focusout', restore);
};

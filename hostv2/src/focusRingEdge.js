// ─── THE LIGHT RING'S FINE EDGE (owner 12/28/2026, handoff/2026-12-28/owner/RING-edge) ───
// The ring keeps the one blue (--neu-c-focus-ring). Light theme adds a 1px --neu-c-focus-edge just outside it, so the ring can be seen (the blue alone
// is under 3:1 on the light plate). Done here because CSS cannot add a shadow to a control without replacing the control's own shadow:
//   a key or a row   the CSS outline becomes the 1px edge, and the blue is a shadow inside it (inset where the ring was inset), over the control's own shadows
//   a field, a field's wrapper, a landed control [data-landed], navigation (the sidebar), a control holding a picture   the outline stays blue
//                    (the field, landing and sidebar gates read it, and a picture would cover an inset shadow); the edge is a 1px shadow just outside it
//   a ring drawn as a shadow or as a border (a select, a few fields)   the edge is a shadow just outside that ring
// This is the ONE place the edge is applied: any control whose ring is --neu-c-focus-ring gets it. Colour --neu-c-focus-edge (neuTokens.focusEdge),
// width --neu-sz-focusEdge (neuTokens.size.focusEdge). Dark has no edge colour, so nothing here runs in dark.
const saved = new Map();   // element -> its own inline values

const channels = (s) => {
  const v = String(s).trim();
  if (v[0] === '#') return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  const n = (v.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  return v.startsWith('color(srgb') ? n.map((c) => c * 255) : n;
};
const same = (a, b) => { const x = channels(a), y = channels(b); return x.length === 3 && y.length === 3 && x.every((c, i) => Math.abs(c - y[i]) < 2); };

const groundOf = (el) => {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const c = getComputedStyle(p).backgroundColor, m = c.match(/[\d.]+/g);
    if (m && (m.length < 4 || Number(m[3]) === 1)) return c;
  }
  return 'var(--neu-c-page)';
};

const layersOf = (v) => (v === 'none' ? [] : v.split(/,(?![^(]*\))/).map((l) => l.trim()));

const EDGE = 'var(--neu-c-focus-edge, var(--neu-c-focus-ring))', RING = 'var(--neu-c-focus-ring)', WIDE = 'var(--neu-sz-focusEdge)';
const spread = (px) => `0 0 0 calc(${px}px + ${WIDE})`;

const put = (el, set) => {
  saved.set(el, Object.keys(set).map((k) => {
    const was = [el.style.getPropertyValue(k), el.style.getPropertyPriority(k)];
    el.style.setProperty(k, set[k].join(', '), 'important');
    return [k, ...was, el.style.getPropertyValue(k)];
  }));
  return true;
};

// A ring the control draws as an outline.
const edge = (el, ring, keep) => {
  if (saved.has(el)) return true;
  const cs = getComputedStyle(el);
  const w = parseFloat(cs.outlineWidth), o = parseFloat(cs.outlineOffset);
  if (cs.outlineStyle === 'none' || !(w > 0) || !same(cs.outlineColor, ring)) return false;
  const own = layersOf(cs.boxShadow);
  const reach = Math.max(o + w, 0);   // how far the ring stands outside the box
  const gap = o > 0 ? [`0 0 0 ${o}px ${groundOf(el)}`] : [];
  if (keep || el.matches('input, textarea, select, [data-landed]') || el.closest('nav') || el.querySelector('img, video, canvas')) return put(el, { 'box-shadow': [...gap, `${spread(reach)} ${EDGE}`, ...own] });
  return put(el, {
    outline: [`${WIDE} solid ${EDGE}`],
    'outline-offset': [`${reach}px`],
    'box-shadow': [...gap, ...(reach > 0 ? [`0 0 0 ${reach}px ${RING}`] : []), ...(o < 0 ? [`inset 0 0 0 ${-o}px ${RING}`] : []), ...own],
  });
};

// A ring the control draws as a shadow spread or as its border.
const edgeRound = (el, ring) => {
  if (saved.has(el)) return true;
  const cs = getComputedStyle(el), own = layersOf(cs.boxShadow);
  const at = own.findIndex((l) => { const m = l.match(/^(.*\)) 0px 0px 0px ([\d.]+)px$/); return !!m && same(m[1], ring); });
  if (at >= 0) return put(el, { 'box-shadow': [...own.slice(0, at + 1), `${spread(parseFloat(own[at].match(/([\d.]+)px$/)[1]))} ${EDGE}`, ...own.slice(at + 1)] });
  if (parseFloat(cs.borderTopWidth) > 0 && same(cs.borderTopColor, ring)) return put(el, { 'box-shadow': [`${spread(0)} ${EDGE}`, ...own] });
  return false;
};

const restore = () => {
  for (const [el, was] of saved) for (const [k, v, pr, mine] of was) {
    if (el.style.getPropertyValue(k) !== mine) continue;   // the app has written its own since: keep it
    if (v) el.style.setProperty(k, v, pr); else el.style.removeProperty(k);
  }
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
  if (!found) for (const n of [...target.querySelectorAll('*')].slice(0, 40)) if (edge(n, ring)) found = true;
  if (!found) for (let n = target, d = 0; n && n !== document.body && d < 3 && !found; n = n.parentElement, d++) found = edgeRound(n, ring);
};

// THE CONTROL'S LOOK IS NEVER HELD. A key can change while it has the focus (Space chooses it), and what was written here carries its old shadows: so on any
// change the edge is taken off, the control's own look is read again with no easing, and the edge is drawn over it.
export const watchFocusRingEdge = () => {
  if (typeof document === 'undefined') return;
  let target = null, frame = 0, retry = 0;
  const changes = new MutationObserver(() => later());
  const watch = () => changes.observe(document.body, { subtree: true, childList: true, attributes: true });
  const redraw = () => {
    frame = 0;
    if (!target) return;
    changes.disconnect();
    const still = [...new Set([...saved.keys(), target])].map((el) => [el, el.style.getPropertyValue('transition'), el.style.getPropertyPriority('transition')]);
    for (const [el] of still) el.style.setProperty('transition', 'none', 'important');
    restore();
    draw(target);
    void target.offsetWidth;   // the new look lands before easing is back on
    for (const [el, v, pr] of still) if (v) el.style.setProperty('transition', v, pr); else el.style.removeProperty('transition');
    changes.takeRecords();
    watch();
  };
  const later = () => { if (target && !frame) frame = requestAnimationFrame(redraw); };
  const off = () => { target = null; changes.disconnect(); cancelAnimationFrame(frame); clearTimeout(retry); frame = 0; restore(); };
  document.addEventListener('focusin', (e) => {
    off();
    if (!e.target || !e.target.style) return;
    target = e.target;
    draw(target);
    watch();
    // a control that eases its outline in is not yet the ring's colour at focus time
    if (!saved.size) retry = setTimeout(later, 150);
  });
  document.addEventListener('focusout', off);
  // a look can also change with no attribute changing (:active, :checked, :hover)
  for (const type of ['keydown', 'keyup', 'pointerover', 'pointerout', 'pointerdown', 'pointerup', 'change']) document.addEventListener(type, later, true);
};

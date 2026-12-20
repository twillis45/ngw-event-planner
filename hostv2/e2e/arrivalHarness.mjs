// ─── DESKTOP ARRIVAL: THE FRAME SAMPLER (owner 12/17/2026: "screen transition on desktop a little jarring ... any click of tiles") ───────────
// One in-page sampler, read the same way by the gate (deskArrivalIsOneFade.spec.mjs) and by the before/after capture. It watches the
// arriving panel (a part page, a sheet, or the Guests / Messages kit) frame by frame from the press, and records what a person would see:
//   ty, tx     how far the panel (and its page inside) sits from its resting place
//   op         the panel's own opacity times every ancestor's (1 = nothing shows through)
//   bgA        the alpha of the panel's own background (1 = opaque ground)
//   inner      the lowest opacity of the panel's content (the fade-in), and its largest offset
//   oldVisible the page that was under the panel is still on screen, under its rect
// It reads and never writes, so it changes nothing it measures.
export const PANEL = '.gk-part, .sheet[role="dialog"], .gk.gk-v2';

export const installArrivalSampler = (page) => page.evaluate((PANEL) => {
  const mat = (el) => { try { const m = new DOMMatrixReadOnly(getComputedStyle(el).transform); return [m.m41, m.m42]; } catch { return [0, 0]; } };
  const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const big = (el) => { const r = el.getBoundingClientRect(); return r.width > 300 && r.height > 300; };
  const chain = (el) => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o; };
  let R = null;
  const sample = () => {
    if (!R) return;
    const now = performance.now();
    const ps = [...document.querySelectorAll(PANEL)].filter((e) => big(e) && !e.hasAttribute('data-under') && getComputedStyle(e).visibility !== 'hidden');
    const p = ps[ps.length - 1] || null;
    const s = { t: performance.timeOrigin + now, panel: null };
    if (p) {
      const cs = getComputedStyle(p); const [tx, ty] = mat(p);
      const kids = [...p.children]; let innerMin = 1; let innerTx = 0; let innerTy = 0;
      const deep = [p.querySelector('.view'), ...kids].filter(Boolean);
      for (const k of deep) { innerMin = Math.min(innerMin, parseFloat(getComputedStyle(k).opacity)); const [a, b] = mat(k); innerTx = Math.max(innerTx, Math.abs(a)); innerTy = Math.max(innerTy, Math.abs(b)); }
      const old = [...document.querySelectorAll('[data-shell-view], .escreen.on, .hero')].filter((e) => big(e) && !p.contains(e));
      s.panel = { cls: String(p.className).split(/\s+/).slice(0, 3).join('.'), tx, ty, op: chain(p), own: parseFloat(cs.opacity), bgA: alpha(cs.backgroundColor), innerMin, innerTx, innerTy, oldVisible: old.length > 0 };
      for (const a of p.getAnimations({ subtree: true })) {
        const ef = a.effect; const tm = ef && ef.getTiming ? ef.getTiming() : {}; let props = [];
        try { props = [...new Set(ef.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)))]; } catch { /* none */ }
        const key = (a.animationName || a.transitionProperty || 'script') + '|' + props.join(',');
        if (!R.anims[key]) R.anims[key] = { name: a.animationName || a.transitionProperty || 'script', duration: tm.duration, infinite: tm.iterations === Infinity, easing: tm.easing, props, target: String(ef.target && ef.target.className || '').split(/\s+/).slice(0, 2).join('.') };
      }
    }
    R.s.push(s);
    R.raf = requestAnimationFrame(sample);
  };
  window.__arr = {
    start(label) {
      R = { label, s: [], anims: {}, click: null, clickPerf: null, raf: 0 };
      const press = (e) => { if (R.click == null) { R.click = performance.timeOrigin + e.timeStamp; R.clickPerf = e.timeStamp; } };
      document.addEventListener('pointerdown', R.pd = press, true);
      document.addEventListener('keydown', R.kd = press, true);
      R.raf = requestAnimationFrame(sample);
      return performance.now();
    },
    stop() { const o = R; cancelAnimationFrame(o.raf); document.removeEventListener('pointerdown', o.pd, true); document.removeEventListener('keydown', o.kd, true); R = null; return { label: o.label, click: o.click, clickPerf: o.clickPerf, samples: o.s, anims: Object.values(o.anims) }; },
  };
}, PANEL);

/** Run fn inside a sampler window. */
export const sampleWindow = async (page, label, fn, ms = 900) => {
  const perf0 = await page.evaluate((l) => window.__arr.start(l), label);
  const node0 = Date.now();   // real wall time beside the page's own clock reading (the page's Date may be pinned): aligns a screencast to the press
  await fn();
  await page.waitForTimeout(ms);
  const r = await page.evaluate(() => window.__arr.stop());
  return { ...r, anchor: { node0, perf0 } };
};

/** What the person saw, in numbers. `rel` is ms from the press. */
export const summarize = (r) => {
  const c = r.click ?? (r.samples[0] ? r.samples[0].t : 0);
  const fr = r.samples.filter((x) => x.t >= c - 8).map((x) => ({ ...x, rel: x.t - c }));
  const withPanel = fr.filter((x) => x.panel);
  let peak = 0;
  for (let i = 1; i < withPanel.length; i++) {
    const a = withPanel[i - 1]; const b = withPanel[i]; const dt = (b.t - a.t) / 1000;
    if (dt <= 0 || !a.panel || !b.panel) continue;
    const dy = Math.abs(Math.max(Math.abs(b.panel.ty), b.panel.innerTy) - Math.max(Math.abs(a.panel.ty), a.panel.innerTy));
    const dx = Math.abs(Math.max(Math.abs(b.panel.tx), b.panel.innerTx) - Math.max(Math.abs(a.panel.tx), a.panel.innerTx));
    peak = Math.max(peak, Math.max(dx, dy) / dt);
  }
  const ghost = withPanel.filter((x) => x.panel.op * x.panel.bgA < 0.95 && x.panel.oldVisible).map((x) => x.rel);
  const blank = withPanel.filter((x) => x.panel.innerMin < 0.1).map((x) => x.rel);
  const moving = withPanel.filter((x) => x.panel.op < 0.99 || x.panel.innerMin < 0.99 || Math.abs(x.panel.ty) > 0.5 || Math.abs(x.panel.tx) > 0.5 || x.panel.innerTx > 0.5 || x.panel.innerTy > 0.5).map((x) => x.rel);
  const span = (a) => (a.length ? Math.round(Math.max(...a) - Math.min(...a)) : 0);
  return {
    label: r.label, frames: withPanel.length, anims: r.anims,
    translatePx: Math.round(Math.max(0, ...withPanel.map((x) => Math.max(Math.abs(x.panel.ty), Math.abs(x.panel.tx), x.panel.innerTx, x.panel.innerTy)))),
    peakPxPerS: Math.round(peak), ghostMs: span(ghost), blankMs: span(blank), motionMs: span(moving),
    minOp: Math.min(1, ...withPanel.map((x) => x.panel.op)), minBgA: Math.min(1, ...withPanel.map((x) => x.panel.bgA)),
    minInner: Math.min(1, ...withPanel.map((x) => x.panel.innerMin)),
    panel: (withPanel[withPanel.length - 1] || {}).panel ? withPanel[withPanel.length - 1].panel.cls : null,
    firstFrameOp: withPanel[0] ? withPanel[0].panel.op : null, firstFrameInner: withPanel[0] ? withPanel[0].panel.innerMin : null,
  };
};

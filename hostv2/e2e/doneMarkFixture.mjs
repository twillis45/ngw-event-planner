// ─── SHARED BY theDoneMarkIsCarved.spec.mjs AND scripts/doneMarkSideBySide.mjs: where every done check is, and how to read it ───
// The done mark is a check drawn ON the done dome (src/neu-dot.css, "THE DONE CHECK"): the tick glyph's own <svg> is the bead.
export const DONE_SEL = '.neu-vp-mark.is-done > svg, .neu-af-donemark > svg, .neu-af-tick > svg, .neu-vpd-row.is-done > svg[data-glyph="tick"], .done-fold .done-ck';

export const collectMarks = (sel) => {
  const vis = (e) => e.getClientRects().length > 0;
  const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;background-image:var(--neu-dot-bead);box-shadow:var(--neu-dot-done-shadow);background-color:var(--neu-status-done);color:var(--neu-c-well)'; document.body.appendChild(probe);
  const pc = getComputedStyle(probe); const ref = { bgImage: pc.backgroundImage, shadow: pc.boxShadow, fill: pc.backgroundColor, well: pc.color }; probe.remove();
  const marks = [...document.querySelectorAll(sel)].filter(vis).map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect(), p = el.parentElement, pcs = getComputedStyle(p), pr = p.getBoundingClientRect();
    const path = el.querySelector('path'); const pathCs = path && getComputedStyle(path);
    const pts = []; if (path && /^M3\.4 8\.6/.test(path.getAttribute('d') || '')) { const L = path.getTotalLength(); for (let i = 0; i <= 12; i++) { const q = path.getPointAtLength(L * i / 12); pts.push([q.x / 16 * r.width, q.y / 16 * r.height]); } }
    const next = el.closest('.neu-vp-mark') ? el.closest('.neu-vp-mark').nextElementSibling : null;
    return {
      kind: p.className + ' > ' + (el.getAttribute('class') || ''), bgImage: cs.backgroundImage, shadow: cs.boxShadow, fill: cs.backgroundColor, ink: cs.color,
      box: { x: r.x, y: r.y, w: r.width, h: r.height }, parentBox: { w: pr.width, h: pr.height }, parentBg: pcs.backgroundColor, parentShadow: pcs.boxShadow,
      hasCheck: pts.length > 0, strokePx: pathCs ? parseFloat(pathCs.strokeWidth) * r.width / 16 : 0, stroke: pathCs ? pathCs.stroke : '', pts,
      label: next ? getComputedStyle(next).color : '', style: el.getAttribute('style') || '',
    };
  });
  return { ref, marks };
};

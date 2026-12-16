// Edge crispness from PAINTED pixels (not CSS). Not a spec itself.
// A profile is the luminance (0..255, sRGB-encoded) along a line perpendicular to an edge, sampled in DEVICE pixels, from inside the surface outward.
//   surface   = mean luminance 5..8 css px inside the edge
//   contrast  = |the most different sample within 2.5 css px of the edge - surface|   (the lit or shade hairline vs the surface)
//   rise      = device px from 10% to 90% of that step on the inner flank (a hairline that is one device pixel wide rises in ~0.8; one smeared
//               over two pixels rises in ~1.6). null when contrast < 6 (no hairline there).
//   fwhm      = full width at half the step, in device px (crisp 1 css px = dpr device px)
import { PNG } from 'pngjs';
export { PNG };
const L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
export const at = (png, x, y) => { const xx = Math.min(png.width - 1, Math.max(0, Math.floor(x))), yy = Math.min(png.height - 1, Math.max(0, Math.floor(y))); return L(png.data, (yy * png.width + xx) * 4); };
const bil = (png, x, y) => { x -= 0.5; y -= 0.5; const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  return at(png, x0, y0) * (1 - fx) * (1 - fy) + at(png, x0 + 1, y0) * fx * (1 - fy) + at(png, x0, y0 + 1) * (1 - fx) * fy + at(png, x0 + 1, y0 + 1) * fx * fy; };
// profile along a ray: origin (ox, oy) in device px is the edge point, (dx, dy) the unit vector pointing OUT of the surface. Returns samples at
// distance t = -8*s .. +4*s device px from the edge (negative = inside), step 1 device px (nearest pixel on axis-aligned rays, bilinear on a diagonal).
export const profile = (png, ox, oy, dx, dy, s, out = 4) => {
  const diag = dx !== 0 && dy !== 0; const res = [];
  for (let t = Math.round(-8 * s); t <= Math.round(out * s); t++) res.push({ t, v: diag ? bil(png, ox + dx * (t + 0.5), oy + dy * (t + 0.5)) : at(png, ox + dx * (t + 0.5), oy + dy * (t + 0.5)) });
  return res;
};
export const edgeStats = (prof, s) => {
  const inside = prof.filter((p) => p.t >= -8 * s && p.t <= -5 * s).map((p) => p.v); const surface = inside.reduce((a, b) => a + b, 0) / inside.length;
  const near = prof.filter((p) => p.t >= -2.5 * s && p.t <= 2.5 * s);
  let best = near[0]; for (const p of near) if (Math.abs(p.v - surface) > Math.abs(best.v - surface)) best = p;
  const step = best.v - surface, contrast = Math.abs(step);
  if (contrast < 6) return { contrast: +contrast.toFixed(1), step: +step.toFixed(1), rise: null, fwhm: null };
  // inner flank: walk from the best sample inward until the profile falls to 10% of the step
  const frac = (p) => (p.v - surface) / step; const i0 = prof.indexOf(best);
  const cross = (level) => { for (let i = i0; i > 0; i--) { const a = frac(prof[i]), b = frac(prof[i - 1]); if (a >= level && b < level) return prof[i].t - (a - level) / (a - b); } return prof[0].t; };
  const rise = cross(0.1) === undefined ? null : Math.abs(cross(0.9) - cross(0.1));
  // FWHM around the best sample
  let lo = i0, hi = i0; while (lo > 0 && frac(prof[lo - 1]) >= 0.5) lo--; while (hi < prof.length - 1 && frac(prof[hi + 1]) >= 0.5) hi++;
  return { contrast: +contrast.toFixed(1), step: +step.toFixed(1), rise: +rise.toFixed(2), fwhm: hi - lo + 1 };
};

// the outer glow: luminance 1..10 css px OUTSIDE the edge, above the ground 26 css px out (a profile taken with out = 26). Returns the peak excess and where it is.
export const halo = (prof, s) => { const far = prof.filter((p) => p.t >= 24 * s && p.t <= 26 * s).map((p) => p.v); if (!far.length) return null; const g = far.reduce((a, b) => a + b, 0) / far.length;
  let best = { d: 0, ex: -999 }; for (const p of prof) if (p.t >= 1 * s && p.t <= 10 * s) { const ex = p.v - g; if (ex > best.ex) best = { d: +(p.t / s).toFixed(1), ex: +ex.toFixed(1) }; } return { ground: +g.toFixed(1), peak: best.ex, at: best.d }; };

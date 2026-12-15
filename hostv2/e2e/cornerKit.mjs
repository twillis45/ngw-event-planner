// Measuring a raised tile's top-left corner from PAINTED pixels (not from CSS). Not a spec itself.
// The rim (the 1px inset hairline) is read along rays from the arc's center: for each angle the RIM MASS is the sum of
// (luminance - the tile's own fill) over the 3px just inside the edge, in luminance*px (a 1px line of contrast C has mass C).
//   corner excess = max over the arc of (mass - the straight-edge mass blended from the left edge to the top edge)   (a rim thicker at the corner reads as a bright spot)
//   kink          = max step of that residual between adjacent samples (3 degrees apart) along the arc
import { PNG } from 'pngjs';
export { PNG };
const L = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
export const bil = (png, x, y) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, W = png.width, d = png.data;
  const at = (xx, yy) => L(d, (Math.min(png.height - 1, Math.max(0, yy)) * W + Math.min(W - 1, Math.max(0, xx))) * 4);
  return at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy;
};
// png: a clip whose arc center sits at (cx, cy) image px; R the radius in css px; s the device scale.
export const rimMass = (png, cx, cy, R, s, deg) => {
  const t = (deg * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t);
  const at = (rCss) => bil(png, cx + rCss * s * c, cy + rCss * s * sn);
  let base = 0, nb = 0; for (let r = R - 9; r <= R - 6; r += 0.25) { base += at(r); nb++; } base /= nb;
  let mass = 0; for (let r = R - 3; r < R; r += 0.125) mass += (at(r) - base) * 0.125;
  return mass;
};
export const corner = (png, cx, cy, R, s) => {
  // The two straight edges may carry different rims (a lit key has more layers on its top than its left), so the arc is compared with the
  // straight-edge value BLENDED linearly from the left edge (180 degrees) to the top edge (270), not with their average.
  const mL = rimMass(png, cx, cy, R, s, 180), mT = rimMass(png, cx, cy, R, s, 270);
  const res = [], degs = []; for (let d = 183; d <= 267; d += 3) { degs.push(d); res.push(rimMass(png, cx, cy, R, s, d) - (mL + (mT - mL) * (d - 180) / 90)); }
  const excess = Math.max(...res);
  let kink = 0; for (let i = 1; i < res.length; i++) kink = Math.max(kink, Math.abs(res[i] - res[i - 1]));
  return { straight: +((mL + mT) / 2).toFixed(1), excess: +excess.toFixed(1), kink: +kink.toFixed(1), peakAt: degs[res.indexOf(excess)] };
};

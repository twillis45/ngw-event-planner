// colorMath.mjs was restored 12/17/2026 (it was never committed with the accent-ink audit). Pin it to the audit's own measured numbers,
// so the selected-tile test cannot pass on a color helper that drifts: docs/audits/2026-12-15_ACCENT_INK.md, light, face (221,224,230).
import { describe, it, expect } from 'vitest';
import { hex2rgb, contrast, deltaE2000 } from '../review-artifacts/accent-ink/colorMath.mjs';

const FACE = [221, 224, 230];
describe('colorMath.mjs reproduces the accent-ink audit', () => {
  it('contrast: ink #1762B7 4.58:1, the bar #4DA3FF 1.99:1, the 4.2 candidate #1D68BE 4.21:1 on the pressed face', () => {
    expect(contrast(hex2rgb('#1762B7'), FACE)).toBeCloseTo(4.58, 1);
    expect(contrast(hex2rgb('#4DA3FF'), FACE)).toBeCloseTo(1.99, 1);
    expect(contrast(hex2rgb('#1D68BE'), FACE)).toBeCloseTo(4.21, 1);
  });
  it('dE2000 to the bar: #1762B7 23.8, #1D68BE 21.2; and black on white is 21:1', () => {
    expect(deltaE2000(hex2rgb('#1762B7'), hex2rgb('#4DA3FF'))).toBeCloseTo(23.82, 0);
    expect(deltaE2000(hex2rgb('#1D68BE'), hex2rgb('#4DA3FF'))).toBeCloseTo(21.2, 0);
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
  });
  it('dE2000 is 0 for the same color and 100 for black against white', () => {
    expect(deltaE2000([10, 20, 30], [10, 20, 30])).toBe(0);
    expect(deltaE2000([255, 255, 255], [0, 0, 0])).toBeCloseTo(100, 0);
  });
});

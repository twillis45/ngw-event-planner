// Captures the three mic states at 390 and 1440 into review-artifacts/mic-haptics/ (read by eye; assertions live in theMicSaysWhatHappened).
import { test, expect } from '@playwright/test';
import { settled } from './fixtures.mjs';
const OUT = 'review-artifacts/mic-haptics';
for (const [w, h] of [[390, 844], [1440, 900]]) {
  for (const state of ['listening', 'denied', 'unsupported']) {
    test(`shot ${state} ${w}`, async ({ page }) => {
      await page.addInitScript((st) => {
        try { localStorage.clear(); } catch {}
        if (st === 'unsupported') { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; return; }
        class F { start() { if (st === 'denied') setTimeout(() => { this.onerror && this.onerror({ error: 'not-allowed' }); this.onend && this.onend(); }, 10); } stop() { this.onend && this.onend(); } }
        window.SpeechRecognition = F; window.webkitSpeechRecognition = F;
      }, state);
      await page.setViewportSize({ width: w, height: h });
      await page.goto('./?elegant=1&micdebug=1');
      await page.getByRole('button', { name: 'Start my event' }).first().click();
      await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
      await settled(page);
      if (state !== 'unsupported') await page.locator('button.voice-door').click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/mic-${state}-${w}.png` });
    });
  }
}

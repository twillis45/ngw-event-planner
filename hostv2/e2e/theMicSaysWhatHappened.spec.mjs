// ─── THE MIC NEVER FAILS SILENTLY (owner 12/15/2026: "fix audio input - microphone issue. its not working for a long time.") ──
//
// The creation screen's "Or speak it instead" door uses the Web Speech API. Every failure used to be a 3.4 s toast
// (gone before it could be read) or nothing at all: an unsupported browser got a live-looking door, a recognizer that
// ended instantly was restarted 40 times and then dropped without a word, a double tap built two recognizers, and
// "service-not-allowed" (Samsung Internet: the engine is missing, the mic is fine) was reported as "mic is blocked".
//
// Each test fakes BOTH globals (Chromium defines both; faking one leaves the real engine in charge). The status line is
// a persistent role=status element (#voice-status), not a toast. Verified in Chromium; not verified on a Samsung device.
import { test, expect } from '@playwright/test';
import { settled } from './fixtures.mjs';

const fresh = async (page, qs = '') => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`./?elegant=1${qs}`);
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await settled(page);
};

// mode: 'ok' | 'not-allowed' | 'service-not-allowed' | 'network' | 'audio-capture' | 'instant-end' | 'no-speech' | 'none'
const fake = (page, mode) => page.addInitScript((m) => {
  window.__recs = [];
  if (m === 'none') { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; return; }
  class FakeRec {
    constructor() { this.lang = ''; window.__recs.push(this); }
    start() {
      this.started = true;
      if (m === 'ok') return;
      setTimeout(() => {
        if (m === 'instant-end') { this.onend && this.onend(); return; }
        if (this.onerror) this.onerror({ error: m });
        if (this.onend) this.onend();
      }, 10);
    }
    stop() { this.stopped = true; if (this.onend) this.onend(); }
    abort() { this.stopped = true; }
    say(text, isFinal = true) {
      const res = [Object.assign([{ transcript: text }], { isFinal, length: 1 })];
      this.onresult && this.onresult({ resultIndex: 0, results: Object.assign(res, { length: 1 }) });
    }
  }
  window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;
}, mode);

const status = (page) => page.locator('#voice-status');

test('unsupported browser: no dead door; the reason and the typing fallback are on screen', async ({ page }) => {
  await fake(page, 'none'); await fresh(page);
  await expect(page.locator('button.voice-door')).toHaveCount(0);
  await expect(status(page)).toContainText(/voice typing isn.t available in this browser/i);
  await expect(status(page)).toContainText(/type|keyboard/i);
});

for (const [code, re] of [
  ['not-allowed', /microphone is blocked.*(lock|site settings)/i],
  ['service-not-allowed', /isn.t available in this browser/i],
  ['network', /connection/i],
  ['audio-capture', /no microphone/i],
]) {
  test(`${code}: a specific message that stays, and the door resets`, async ({ page }) => {
    await fake(page, code); await fresh(page);
    await page.locator('button.voice-door').click();
    await expect(status(page)).toContainText(re);
    await page.waitForTimeout(4500);                       // longer than the old 3.4 s toast
    await expect(status(page), `${code} message outlives a toast`).toContainText(re);
    await expect(page.locator('button.voice-door')).toHaveAttribute('aria-pressed', 'false');
    if (code === 'service-not-allowed') await expect(status(page)).not.toContainText(/blocked/i);
  });
}

test('a recognizer that ends at once is not restarted forever in silence', async ({ page }) => {
  await fake(page, 'instant-end'); await fresh(page);
  await page.locator('button.voice-door').click();
  await expect(status(page)).toContainText(/didn.t start/i, { timeout: 5000 });
  const n = await page.evaluate(() => window.__recs.length);
  expect(n, 'recognizers built').toBeLessThanOrEqual(4);
  await expect(page.locator('button.voice-door')).toHaveAttribute('aria-pressed', 'false');
});

test('a double tap builds one recognizer', async ({ page }) => {
  await fake(page, 'ok'); await fresh(page);
  await page.evaluate(() => { const b = document.querySelector('button.voice-door'); b.click(); b.click(); });
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.__recs.filter((r) => r.started).length)).toBe(1);
});

test('listening shows; a result lands in the field; stop returns focus to it', async ({ page }) => {
  await fake(page, 'ok'); await fresh(page);
  const door = page.locator('button.voice-door');
  await door.click();
  await expect(door).toContainText(/listening/i);
  await page.evaluate(() => window.__recs[0].say('crab feast for 20', true));
  await expect(page.locator('#smart-text-input')).toHaveValue(/crab feast for 20/);
  await door.click();
  await expect(door, 'the door retires once there is text').toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement && document.activeElement.id)).toBe('smart-text-input');
});

test('stopping after silence says nothing was heard', async ({ page }) => {
  await fake(page, 'ok'); await fresh(page);
  const door = page.locator('button.voice-door');
  await door.click(); await door.click();
  await expect(status(page)).toContainText(/didn.t hear anything/i);
});

test('the page going to the background stops the mic', async ({ page }) => {
  await fake(page, 'ok'); await fresh(page);
  await page.locator('button.voice-door').click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('button.voice-door')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => window.__recs[0].stopped)).toBe(true);
});

test('?micdebug=1 prints the one-line diagnostic with the last error code', async ({ page }) => {
  await fake(page, 'service-not-allowed'); await fresh(page, '&micdebug=1');
  await page.locator('button.voice-door').click();
  const line = page.locator('#mic-check');
  await expect(line).toContainText(/secure:/i);
  await expect(line).toContainText(/SpeechRecognition:\s*yes/i);
  await expect(line).toContainText(/permission:/i);
  await expect(line).toContainText(/last error:\s*service-not-allowed/i);
  await expect(line).toContainText(/UA:/);
});

test('without ?micdebug=1 there is no diagnostic line', async ({ page }) => {
  await fake(page, 'ok'); await fresh(page);
  await expect(page.locator('#mic-check')).toHaveCount(0);
});

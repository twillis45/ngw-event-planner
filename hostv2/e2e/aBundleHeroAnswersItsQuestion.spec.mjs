// ─── THE BUNDLE HERO ANSWERS ITS OWN QUESTION (owner, live 916415ce, 11/30/2026:
// "This question and cta or response don't match.") ──────────────────────────
// On the sample "Test — Dinner (tomorrow, vendors)" the hero asked "Seated
// dinner or buffet / family-style?" with no options and no Our pick, over the
// lit button "Resolve 6 decisions". The decisions bundle picked its headline
// from its lead child and its panel from its first child (lib aBundleHeadline
// IsItsButton.test.js has the measurement). Now one lead: the question shows
// its options, our pick with its reason, and the button is "Go with <the
// pick>", which answers that question. Phone 390×844, iPad 1194×834, desktop 1440×900 and wide 1920×1080.
import { test, expect, settled } from './fixtures.mjs';

const goWith = (label) => { const t = String(label).replace(/\s*\/.*$/, '').trim(); return 'Go with ' + (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t); };

// Phone, iPad, desktop and wide (owner, 11/30/2026: every check).
for (const [w, h] of [[390, 844], [1194, 834], [1440, 900], [1920, 1080]]) {
  test(`${w}: the sample dinner's hero asks one call and its button answers it`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.goto('');
    await settled(page);
    const ask = page.locator('.hzone h2.ask').first();
    const card = page.locator('.hero-card').first();
    await expect(ask).toHaveText(/\?$/);
    // A question on the hero carries its panel: options, our pick and its reason.
    await expect(card).toHaveClass(/decision-hero/);
    const pick = card.locator('.decopt.pick');
    await expect(pick).toHaveCount(1);
    await expect(pick.locator('.decopt-badge')).toHaveText(/our pick/i);
    await expect(pick.locator('.decopt-note')).toBeVisible();
    expect((await pick.locator('.decopt-note').innerText()).trim().length).toBeGreaterThan(10);
    // The lit button names that answer; the bundle's own CTA is not lit beside it.
    const name = (await pick.locator('.decopt-name').innerText()).trim();
    // The lit button: in the hero card, or in the new shell's action slot
    // ([data-shell-cta]), where the default shell (12/1/2026) draws it.
    const go = page.locator('.hero-card [data-pick-go], [data-shell-cta] [data-pick-go]').first();
    await expect(go).toHaveText(goWith(name));
    await expect(page.locator('.hero-card, [data-shell-cta]').getByRole('button', { name: /^Resolve \d+ decisions/ })).toHaveCount(0);
    // …and it answers the question asked: tapping it moves the hero on.
    const before = (await ask.innerText()).trim();
    await go.click();
    await expect(ask).not.toHaveText(before);
  });
}

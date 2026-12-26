// ─── CREATE, ON THE WAVE 1 FRAME (owner, 12/1/2026: "go with recommendations") ──
//
// The "+ New plan" page approved from renders: the question at the display size,
// the sentence in a field that shows all of it, and "What I heard" as rows (one
// per fact, a label and a value) instead of a chip row. From 1280 wide the rows
// and the button sit in Next step's panel beside the question; on the phone the
// button spans the screen and stays in view. A past date says why the button is
// off, right above it. Both shells, phone and desktop.
// Made-up plans; no real names.
import { test, expect } from '@playwright/test';
import { settled } from './fixtures.mjs';

const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };
const SENTENCE = "Mom's 80th birthday in Santa Fe, NM, 30 people, June 20 to June 24, sit-down lunch, she uses a walker, and a mariachi band";

const open = async (page, size, shell) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
  await page.setViewportSize(size);
  await page.goto('./?elegant=1' + (shell === 'new' ? '&shell=new' : ''));
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByRole('heading', { name: 'What are we planning?' })).toBeVisible({ timeout: 20000 });
  await settled(page);
};
const type = async (page, text) => {
  await page.fill('#smart-text-input', text);
  await page.waitForTimeout(700);
};

for (const shell of ['default', 'new']) {
  test.describe(`${shell} shell`, () => {
    test('empty: the question at the display size, no label above it, the approved words', async ({ page }) => {
      await open(page, PHONE, shell);
      const stage = page.locator('.create-stage');
      await expect(stage).not.toContainText('New event');
      const sizes = await page.evaluate(() => {
        const h = document.querySelector('.create-stage h1');
        const probe = document.createElement('div');
        probe.style.fontSize = 'var(--t-display)';
        document.body.appendChild(probe);
        const want = getComputedStyle(probe).fontSize;
        probe.remove();
        return { got: getComputedStyle(h).fontSize, want, weight: getComputedStyle(h).fontWeight };
      });
      expect(sizes.got).toBe(sizes.want);
      expect(sizes.weight).toBe('800');
      await expect(page.getByRole('button', { name: 'Or speak it instead' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Answer a few quick questions instead ›' })).toBeVisible();
      await expect(stage).toContainText('You get a real plan — guests, food, budget, the day. Change anything.');
      await expect(stage).not.toContainText('Rather answer');
    });

    test('a sentence that parses reads back as rows, and the field shows all of it', async ({ page }) => {
      await open(page, PHONE, shell);
      await type(page, SENTENCE);
      await expect(page.getByRole('heading', { name: 'What I heard' })).toBeVisible();
      const labels = await page.locator('[data-heard-row] .heard-t').allTextContents();
      expect(labels).toEqual(['Occasion', 'Guests', 'Dates', 'Who it’s for', 'Town', 'Budget', 'Travel', 'Staying over']);
      await expect(page.locator('[data-heard-row="type"]')).toContainText('Birthday');
      await expect(page.locator('[data-heard-row="date"]')).toContainText('Jun 20 – Jun 24');
      await expect(page.locator('[data-heard-row="budget"]')).toContainText('Add');
      const field = await page.locator('#smart-text-input').evaluate((el) => ({
        tag: el.tagName, overflowY: el.scrollHeight - el.clientHeight, overflowX: el.scrollWidth - el.clientWidth,
      }));
      expect(field.tag).toBe('TEXTAREA');
      expect(field.overflowY).toBeLessThanOrEqual(2);
      expect(field.overflowX).toBeLessThanOrEqual(2);
      await expect(page.getByRole('heading', { name: 'Didn’t make it into the plan' })).toBeVisible();
      await expect(page.locator('.create-stage')).toContainText('Handle them yourself.');
      // The button spans the column and is on screen without scrolling.
      const geo = await page.evaluate(() => {
        const b = document.querySelector('button.cta.big').getBoundingClientRect();
        const f = document.getElementById('smart-text-input').getBoundingClientRect();
        return { bw: b.width, fw: f.width, top: b.top, bottom: b.bottom, vh: innerHeight };
      });
      expect(geo.bw).toBeGreaterThanOrEqual(geo.fw - 2);
      expect(geo.bottom).toBeLessThanOrEqual(geo.vh);
    });

    test('a row opens its editor under it', async ({ page }) => {
      await open(page, PHONE, shell);
      await type(page, SENTENCE);
      const row = page.locator('[data-heard-row="budget"]');
      await row.click();
      const tier = page.getByRole('button', { name: /^Lean / });
      await expect(tier).toBeVisible();
      const [r, t] = [await row.boundingBox(), await tier.boundingBox()];
      expect(t.y).toBeGreaterThanOrEqual(r.y + r.height - 1);
    });

    test('a sentence that cannot be read asks for the occasion and offers no button', async ({ page }) => {
      await open(page, PHONE, shell);
      await type(page, 'something nice for my sister');
      await expect(page.getByRole('heading', { name: 'Which occasion is it?' })).toBeVisible();
      await expect(page.locator('button.cta.big')).toHaveCount(0);
      await expect(page.locator('[data-heard-row="type"]')).toContainText('Pick one');
      await expect(page.getByRole('button', { name: 'Watch Party', exact: true })).toBeVisible();
      // Return does not add a line to her sentence.
      await page.locator('#smart-text-input').press('Enter');
      await expect(page.locator('#smart-text-input')).toHaveValue('something nice for my sister');
    });

    test('a past date: the button is off and says why, right above it', async ({ page }) => {
      await open(page, PHONE, shell);
      await type(page, 'birthday dinner for 12 on March 3, 2025');
      const cta = page.locator('button.cta.big');
      await expect(cta).toBeDisabled();
      const why = page.locator('.create-submitbar [role="alert"]');
      await expect(why).toContainText('pick a future date');
      const [w, c] = [await why.boundingBox(), await cta.boundingBox()];
      expect(w.y + w.height).toBeLessThanOrEqual(c.y + 1);
      await expect(page.locator('[data-heard-row="date"]')).toContainText('Mar 3, 2025');
    });

    test('from 1280 wide, what I heard and the button sit beside the question', async ({ page }) => {
      await open(page, DESK, shell);
      await type(page, SENTENCE);
      const geo = await page.evaluate(() => {
        const f = document.getElementById('smart-text-input').getBoundingClientRect();
        const p = document.querySelector('.heard-panel').getBoundingClientRect();
        const b = document.querySelector('button.cta.big').getBoundingClientRect();
        return { fr: f.right, pl: p.left, pt: p.top, ft: f.top, bl: b.left, br: b.right, pr: p.right };
      });
      expect(geo.pl).toBeGreaterThanOrEqual(geo.fr);
      expect(geo.pt).toBeLessThanOrEqual(geo.ft);
      expect(geo.bl).toBeGreaterThanOrEqual(geo.pl - 1);
      expect(geo.br).toBeLessThanOrEqual(geo.pr + 1);
    });

    test('the panel knows whether it has a button from a class, not :has()', async ({ page }) => {
      // Owner, 12/1/2026: the panel's closing border reads a stage class
      // (has-submit), so WebKit never evaluates a :has() rule on Create.
      await open(page, DESK, shell);
      await type(page, 'something nice for my sister');
      const stage = page.locator('.create-stage');
      await expect(stage).not.toHaveClass(/has-submit/);
      const noButton = await page.locator('.heard-panel').evaluate((el) => getComputedStyle(el).borderBottomWidth);
      expect(noButton).toBe('1px');
      await type(page, SENTENCE);
      await expect(stage).toHaveClass(/has-submit/);
      const withButton = await page.locator('.heard-panel').evaluate((el) => getComputedStyle(el).borderBottomWidth);
      expect(withButton).toBe('0px');
    });
  });
}

// WHICH DAY (owner, 12/25/2026): the weekday she said is not the typed date's. The browser's clock is fixed at Friday,
// December 25, 2026, so no line here depends on the day it runs. Her sentence is invented.
for (const shell of ['default', 'new']) {
  test.describe(`${shell} shell: which day is it`, () => {
    const ASK = 'Sunday brunch Dec 30 for 12';
    const start = async (page, size) => {
      await page.clock.setFixedTime(new Date(2026, 11, 25, 12));
      await open(page, size, shell);
      await type(page, ASK);
    };
    const question = (page) => page.locator('[data-which-day]');
    const dateRow = (page) => page.locator('[data-heard-row="date"] .heard-v');
    const saved = (page) => page.evaluate(() => {
      const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').pop();
      return e ? [e.name, e.date] : null;
    });

    test('320x640: the question is clear of the pinned button and both days are tappable', async ({ page }) => {
      await start(page, { width: 320, height: 640 });
      await expect(question(page).getByRole('heading', { name: 'Which day is it?' })).toBeVisible();
      await expect(question(page)).toContainText('You said Sunday, but Dec 30 is a Wednesday.');
      await expect(question(page).getByRole('button')).toHaveText(['Wednesday, Dec 30', 'Sunday, Dec 27']);
      await expect(dateRow(page)).toContainText('Wed, Dec 30 · which day?');
      await expect(page.locator('.create-stage')).not.toContainText('Didn’t make it into the plan');
      const geo = await page.evaluate(() => {
        const chips = [...document.querySelectorAll('[data-which-day] .chip')].map((b) => b.getBoundingClientRect());
        return {
          heights: chips.map((r) => r.height), bottom: Math.max(...chips.map((r) => r.bottom)),
          bar: document.querySelector('.create-submitbar').getBoundingClientRect().top,
          over: document.documentElement.scrollWidth - innerWidth,
          looks: [...document.querySelectorAll('[data-which-day] .chip')].map((b) => {
            const s = getComputedStyle(b); return [s.color, s.backgroundImage, s.backgroundColor, s.borderColor, s.boxShadow, b.getAttribute('aria-pressed')].join('|');
          }),
        };
      });
      for (const h of geo.heights) expect(h).toBeGreaterThanOrEqual(44);
      expect(geo.bottom).toBeLessThanOrEqual(geo.bar);
      expect(geo.over).toBeLessThanOrEqual(0);
      expect(geo.looks[0]).toBe(geo.looks[1]);   // neither day looks chosen
    });

    test('Return closes the keyboard and does not skip the question', async ({ page }) => {
      await start(page, PHONE);
      await page.locator('#smart-text-input').press('Enter');
      await expect(page.locator('#smart-text-input')).not.toBeFocused();
      await expect(question(page)).toBeVisible();
      expect(await saved(page)).toBeNull();
    });

    test('an answer stands until the typed date or weekday changes', async ({ page }) => {
      await start(page, PHONE);
      await question(page).getByRole('button', { name: 'Sunday, Dec 27' }).click();
      await expect(question(page)).toHaveCount(0);
      await expect(dateRow(page)).toContainText('Sun, Dec 27');
      await type(page, ASK + ' at my house');
      await expect(question(page)).toHaveCount(0);
      await type(page, 'Sunday brunch Dec 29 for 12');
      await expect(question(page)).toContainText('Dec 29 is a Tuesday');
      await expect(dateRow(page)).toContainText('Tue, Dec 29 · which day?');
      // Changing it back does not bring the old answer back.
      await type(page, ASK);
      await expect(question(page)).toBeVisible();
    });

    test('answered with the weekday’s date: saved on it, the name keeps the weekday', async ({ page }) => {
      await start(page, PHONE);
      await question(page).getByRole('button', { name: 'Sunday, Dec 27' }).click();
      await page.locator('button.cta.big').click();
      await expect.poll(() => saved(page)).toEqual(['Sunday Brunch', '2026-12-27']);
    });

    test('skipped: saved on the typed date, the weekday is not in the name', async ({ page }) => {
      await start(page, PHONE);
      await page.locator('button.cta.big').click();
      await expect.poll(() => saved(page)).toEqual(['Brunch', '2026-12-30']);
    });
  });
}

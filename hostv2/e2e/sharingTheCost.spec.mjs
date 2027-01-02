// SHARING THE COST (4.15; owner-approved words 1/1/2027): the invite, Who pays for what, the guest list and the
// checklist step say the host's own figures, on phones, both iPads and wide screens, in both looks. Fictional sample
// data only.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const CODE = 'share-cost-code-000001';
const ADULT = { label: 'Working adults', amount: 50 };
const STUDENT = { label: 'Students', amount: 20 };
const plan = (cs) => ({ id: 'cust-share', name: 'Family reunion weekend', type: 'Family Reunion', date: dateIn(169), startTime: '14:00',
  isDestination: true, city: 'Santa Fe', state: 'NM', venue: 'The Willow Room', hostName: 'Rosa', rsvpCode: CODE,
  guestMode: 'list', guestEstimate: 12, budget: [], vendors: [], timeline: [{ id: 'own-1', task: 'Call Aunt June', done: true }],
  guests: [{ id: 'g1', name: 'Jordan', rsvp: 'Yes' }, { id: 'g2', name: 'Ana', rsvp: 'Yes' }],
  costSharing: { mode: 'pooled-dues', cadence: 'monthly', ...cs } });

const seed = (page, ev) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
  localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, ev);

const SHOTS = process.env.SHARE_SHOTS;
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

// iPad and phone first, then wide (owner, 12/28/2026).
const SIZES = [[834, 1194], [1194, 834], [390, 844], [360, 800], [412, 915], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]];
for (const [width, height] of SIZES) {
  for (const [look, flag] of [['default', ''], ['depth', 'neu=1']]) {
    const tag = `${look}-${width}`;
    const home = '?' + flag;
    test(`one amount: invite, who pays, guest list, checklist (${tag})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await seed(page, plan({ tiers: [ADULT], reason: 'So Grandma can come.' }));
      await page.goto(`?rsvp=${CODE}${flag ? '&' + flag : ''}`);
      const share = page.locator('[data-invite-share]');
      await expect(share.locator('div')).toHaveText(['We’re sharing the cost: $50 a person, monthly.', 'So Grandma can come.']);
      await share.scrollIntoViewIfNeeded(); await settled(page); await noSideScroll(page); await shot(page, `invite-one-${tag}`);

      await page.goto(home); await settled(page);
      await openSectionByName(page, 'Who pays for what'); await settled(page);
      const says = page.locator('[data-cost-says]');
      await expect(says).toHaveText('Your invite says this: $50 a person, monthly.');
      // Owner, 1/2/2027: she is told guests read her reason, and no line adds the groups up.
      await expect(page.locator('[data-reason-seen]')).toHaveText('Guests will see this on your invite.');
      await expect(page.getByText(/One of each group/)).toHaveCount(0);
      await says.scrollIntoViewIfNeeded(); await noSideScroll(page); await shot(page, `whopays-one-${tag}`);

      await page.goto(home); await settled(page);
      await openSectionByName(page, 'Guests & invite'); await settled(page);
      await expect(page.locator('[data-cost-share]')).toHaveText('Everyone’s share: $50 a person, monthly');
      await noSideScroll(page); await shot(page, `guests-one-${tag}`);

      await page.goto(home); await settled(page);
      await openSectionByName(page, 'Your checklist'); await settled(page);
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].timeline.some((t) => t.task === 'Collect everyone’s share'))).toBe(true);
      // The step is undated (no source says when), so it sits under "No date set"; its line is under its name.
      if (look === 'depth') await page.locator('[data-neu-ck-phase="nodate"]').click();
      else await page.getByRole('button', { name: /No date set/ }).first().click();
      const note = page.locator('[data-step-note]:visible').first();
      await expect(note).toHaveText('$50 a person, monthly. It isn’t counted in your spending.');
      await note.scrollIntoViewIfNeeded(); await settled(page); await noSideScroll(page); await shot(page, `checklist-${tag}`);
    });

    test(`several groups: she is asked first (${tag})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await seed(page, plan({ tiers: [ADULT, STUDENT] }));
      await page.goto(home); await settled(page);
      await openSectionByName(page, 'Who pays for what'); await settled(page);
      const ask = page.locator('[data-cost-ask]');
      await expect(ask).toContainText('Show every group’s amount on the invite? Guests will see what other groups pay.');
      await ask.scrollIntoViewIfNeeded(); await noSideScroll(page); await shot(page, `whopays-ask-${tag}`);
      await ask.getByText('Keep them off').click();
      await page.goto(`?rsvp=${CODE}${flag ? '&' + flag : ''}`);
      await expect(page.locator('[data-invite-share] div')).toHaveText(['We’re sharing the cost. Rosa will tell you your share.']);
      await page.goto(home); await settled(page);
      await openSectionByName(page, 'Who pays for what'); await settled(page);
      await page.locator('[data-cost-ask]').getByText('Show them').click();
      await page.goto(`?rsvp=${CODE}${flag ? '&' + flag : ''}`);
      const share = page.locator('[data-invite-share]');
      await expect(share.locator('div')).toHaveText(['We’re sharing the cost, monthly:', 'Working adults: $50 a person', 'Students: $20 a person']);
      await share.scrollIntoViewIfNeeded(); await settled(page); await noSideScroll(page); await shot(page, `invite-several-${tag}`);
      await page.goto(home); await settled(page);
      await openSectionByName(page, 'Guests & invite'); await settled(page);
      await expect(page.locator('[data-cost-share]')).toHaveText('Shares: Working adults $50, Students $20, monthly');
      await shot(page, `guests-several-${tag}`);
    });
  }
}

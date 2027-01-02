// ONE INVITE PATH (owner report, 12/2/2026, about 11:45 PM EST: "Old invite
// path showing up under parts=new"). Under ?parts=new every way into the
// invite opens the Guests kit: the checklist's "Open the invite" lands on Your
// invite, its Send opens "Send the invite", and "Open the nudge" opens the
// kit's Nudge. The old Guest list's invites block, the old send sheet
// (InviteToTheList, [data-invite-list]) and the old nudge (NudgeTheList,
// [data-nudge-list]) open only on the old path, ?parts=old, as they were.
// Made-up guests at @example.com; every request is answered here, nothing is
// sent anywhere. Its own viewports, 390 and 1194, on its own 5277 bundle.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const EV = (guests, extra = {}) => ({
  id: 'one-path', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'one-path-code-00001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  vendors: [], budget: [], timeline: [], guests, ...extra,
});
const GUESTS = [
  { id: 'g1', name: 'Avery Stone', email: 'avery@example.com' },
  { id: 'g2', name: 'Blake Rivers', email: 'blake@example.com' },
  { id: 'g3', name: 'Casey Moore', phone: '(555) 010-3333' },
];
const INVITED = () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString();
  return EV(GUESTS.map((g) => ({ ...g, invitedAt: at, invitedVia: g.email ? 'email' : 'text' })), { invitesSentAt: at, invitesSentVia: 'email',
    // asked, so the chase step leads (every plan that serves food has this step: J5, owner/wave3/WORDING.md, approved 12/31/2026)
    allergiesNoted: true, timeline: [{ id: 'pbt-one-path-hs-allergy', task: 'Ask about food allergies', leadDays: -14, done: true, category: 'planning' }] });
};

// The owner's phone (12/3/2026, 12:01 AM EST, live): the board's hero read
// "Catch up on this step", the late Watch Party step "Group text invite;
// assign snacks/drinks if potluck" with "Open the invite" and "Mark done". Its
// calls are answered so that step is the hero.
const STEP = 'pbt-one-path-t_invite';
const LATE = () => EV(GUESTS, {
  type: 'Watch Party', name: 'Finals watch', date: dateIn(4), createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  venue: 'Home', venueConfirmed: true, dietaryNoted: true, allergiesNoted: true, totalBudget: 400, rainPlan: 'Indoors',
  foodChoices: { major_event: 'NBA Finals', tourney_span: 'Just this game/match', reg_sport: 'Basketball (NBA)', menu: 'Wings and dip', ppv_cost: 'Subscription I have', potluck: 'Host feeds, guests bring drinks', alcohol: 'Beer and sodas', screen: 'One TV' },
  timeline: [{ id: STEP, task: 'Group text invite; assign snacks/drinks if potluck', leadDays: -7, week: '1 week out', done: false, owner: '', category: 'planning', phase: 'guest' }],
});
const heroOpensTheInvite = async (page) => {
  const card = page.locator(`[id="card-decision:${STEP}"]`);
  // Since hero-step-plain (owner OK 12/3) the late step is the hero's own ask,
  // renamed by the reconcile pass to "Send the invite"; the card under it no
  // longer repeats the step.
  await expect(page.locator('.hero h2.ask').first()).toHaveText(/^Send the invite\b/i);
  await expect(card).toBeVisible();
  const cta = card.getByRole('button', { name: 'Send the invite' });
  await expect(cta).toBeVisible();
  await cta.click();
};

const boot = async (page, [w, h], ev, flag, more = '') => {
  await page.setViewportSize({ width: w, height: h });
  const sends = [];
  await page.route(`${PROJECT}/**`, (route) => {
    const url = route.request().url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/public/invite/')) {
      return route.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: ev.rsvpCode, goingCount: 0 } } });
    }
    // Nothing goes out just by opening a door: no message is posted.
    if (req.method() === 'POST' && /\/messages$/.test(url.pathname)) sends.push(url.pathname);
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.addInitScript(([sess, e]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), ev]);
  await page.goto(BASE + '?parts=' + flag + more);
  await settled(page);
  return sends;
};

// The checklist, drafted from the playbook, with its step's own button.
const checklistButton = async (page, name) => {
  await openSectionByName(page, 'Your checklist', { settle: 700 });
  const draft = page.getByRole('button', { name: /Draft my checklist/ });
  if (await draft.count()) await draft.first().click();
  const btn = page.getByRole('button', { name });
  await expect(page.getByRole('button', { name: /^Open the step$/ }).or(btn).first()).toBeVisible({ timeout: 10_000 });
  if (!(await btn.count())) {
    // The phone shows the step first; the iPad lists it. A group holds the rest.
    const step = page.getByRole('button', { name: /^Open the step$/ });
    if (await step.count()) await step.first().click();
  }
  if (!(await btn.count())) {
    const groups = page.locator('button').filter({ hasText: / left$/ });
    for (let i = 0; i < await groups.count() && !(await btn.count()); i++) { await groups.nth(i).click(); await page.waitForTimeout(300); }
  }
  await btn.first().scrollIntoViewIfNeeded();
  await btn.first().click();
};

const OLD_SEND = '[data-invite-list]';
const OLD_NUDGE = '[data-nudge-list]';

for (const vp of [[390, 844], [1194, 834]]) {
  const at = `${vp[0]}`;

  // ?shell=old: the hero card's own "Send the invite" is the old shell's board
  // (the new shell, the default since #417, puts the step's action at the foot;
  // its counterpart is "the default shell · the owner's phone path" below).
  test(`?shell=old · parts=new · the owner's phone path: the hero's "Send the invite", then choosing guests, is the kit · ${at}`, async ({ page }) => {
    const sends = await boot(page, vp, LATE(), 'new', '&shell=old');
    await heroOpensTheInvite(page);
    const invite = page.locator('[data-guests-kit="invite"]');
    await expect(invite).toBeVisible();
    await expect(page.getByRole('button', { name: /^Invite your guest list/ })).toHaveCount(0);
    await invite.locator('[data-open-send]').click();
    const send = page.getByRole('dialog', { name: 'Send the invite' });
    await expect(send).toBeVisible();
    // "Send to one guest instead (N)" on main; "Send to one guest at a time" once send-sheet-clarity lands.
    await send.getByRole('button', { name: /^Send to one guest/ }).click();
    const one = send.locator('[data-one]');
    await expect(one).toBeVisible();
    await expect(one).toContainText('Avery Stone');
    await expect(one).toContainText('Casey Moore');
    await expect(page.locator(OLD_SEND)).toHaveCount(0);
    expect(sends).toEqual([]);
  });

  test(`parts=new · the checklist's "Open the invite" opens Your invite, and its Send is the new sheet · ${at}`, async ({ page }) => {
    const sends = await boot(page, vp, EV(GUESTS), 'new');
    await checklistButton(page, /^Open the invite$/);
    const invite = page.locator('[data-guests-kit="invite"]');
    await expect(invite).toBeVisible();
    // Back goes to the checklist it came from, by name.
    await expect(invite.getByRole('button', { name: 'Back to Your checklist' })).toBeVisible();
    await expect(page.getByText('Share & invite', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Invite your guest list/ })).toHaveCount(0);
    await invite.locator('[data-open-send]').click();
    await expect(page.getByRole('dialog', { name: 'Send the invite' })).toBeVisible();
    await expect(page.locator(OLD_SEND)).toHaveCount(0);
    expect(sends).toEqual([]);
  });

  test(`parts=new · the Guests door's Send is the new sheet · ${at}`, async ({ page }) => {
    await boot(page, vp, EV(GUESTS), 'new');
    await openSectionByName(page, 'Guests', { settle: 700 });
    await page.locator('[data-guests-kit] [data-step="invite"]').click();
    await page.locator('[data-guests-kit="invite"] [data-open-send]').click();
    await expect(page.getByRole('dialog', { name: 'Send the invite' })).toBeVisible();
    await expect(page.locator(OLD_SEND)).toHaveCount(0);
  });

  test(`parts=new · "Open the nudge" opens the kit's Nudge · ${at}`, async ({ page }) => {
    const sends = await boot(page, vp, INVITED(), 'new');
    await checklistButton(page, /^Open the nudge$/);
    await expect(page.locator('[data-guests-kit="guests"]')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Nudge' })).toBeVisible();
    await expect(page.locator(OLD_NUDGE)).toHaveCount(0);
    expect(sends).toEqual([]);
  });

  test(`?shell=old · parts=old · the owner's phone path keeps the old Guest list and the old picker · ${at}`, async ({ page }) => {
    const sends = await boot(page, vp, LATE(), 'old', '&shell=old');
    await heroOpensTheInvite(page);
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
    await page.getByRole('button', { name: /^Invite your guest list/ }).first().click();
    const list = page.locator(OLD_SEND);
    await expect(list).toBeVisible();
    await list.getByRole('button', { name: /^Send to one guest instead/ }).click();
    await expect(list).toContainText('Avery Stone');
    await expect(page.getByRole('dialog', { name: 'Send the invite' })).toHaveCount(0);
    expect(sends).toEqual([]);
  });

  test(`parts=new · ?open=invite lands on Your invite, by its name · ${at}`, async ({ page }) => {
    await boot(page, vp, EV(GUESTS), 'new', '&open=invite');
    const invite = page.locator('[data-guests-kit="invite"]');
    await expect(invite).toBeVisible();
    await expect(invite).toHaveAttribute('aria-label', 'Your invite');
    await expect(page.locator('[data-guests-kit="invite-design"]')).toHaveCount(0);
  });

  test(`parts=old · ?open=invite keeps the old Invite page · ${at}`, async ({ page }) => {
    await boot(page, vp, EV(GUESTS), 'old', '&open=invite');
    await expect(page.getByRole('heading', { name: 'Invite page' })).toBeVisible();
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
  });

  test(`parts=old · the checklist keeps the old Guest list and the old send sheet · ${at}`, async ({ page }) => {
    const sends = await boot(page, vp, EV(GUESTS), 'old');
    await checklistButton(page, /^Open the invite$/);
    await expect(page.locator('[data-guests-kit="invite"]')).toHaveCount(0);
    await page.getByRole('button', { name: /^Invite your guest list/ }).first().click();
    await expect(page.locator(OLD_SEND)).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Send the invite' })).toHaveCount(0);
    expect(sends).toEqual([]);
  });

  test(`parts=old · "Open the nudge" keeps the old nudge · ${at}`, async ({ page }) => {
    await boot(page, vp, INVITED(), 'old');
    await checklistButton(page, /^Open the nudge$/);
    await expect(page.locator(OLD_NUDGE)).toBeVisible();
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
  });
}

// THE BOARD'S GUESTS DOOR (Guests path audit F-04, 12/3/2026): the "✓ Guests"
// ribbon on a tall iPad (834) and the "Guests — handled" chip at 1194 opened
// the old Guest list at its count. Under ?parts=new they open the kit's Guests.
for (const [vp, door] of [[[834, 1194], 'ribbon'], [[1194, 834], 'chip']]) {
  const handled = (page) => (door === 'ribbon'
    ? page.locator('[data-tt-ribbon] [data-part="headcount"]')
    : page.locator('[aria-label^="Guests — handled"]').first());
  // The "Guests — handled" chip is the old shell's board at 1194. On the
  // default shell the Guests door opening the kit is "the Guests door's Send is
  // the new sheet" above.
  const pin = door === 'chip' ? '&shell=old' : '';
  const shown = pin ? '?shell=old · ' : '';

  test(`${shown}parts=new · the board's handled Guests ${door} opens the kit's Guests · ${vp[0]}`, async ({ page }) => {
    await boot(page, vp, EV(GUESTS), 'new', pin);
    await expect(handled(page)).toBeVisible();
    await handled(page).click();
    await expect(page.locator('[data-guests-kit="guests"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Guest list' })).toHaveCount(0);
  });

  test(`${shown}parts=old · the board's handled Guests ${door} keeps the old Guest list · ${vp[0]}`, async ({ page }) => {
    await boot(page, vp, EV(GUESTS), 'old', pin);
    await expect(handled(page)).toBeVisible();
    await handled(page).click();
    await expect(page.getByRole('heading', { name: 'Guest list' })).toBeVisible();
    await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
  });
}

// THE DEFAULT SHELL (#417): the owner's phone path on the shell everyone now
// gets. The late step is the hero's ask, and its "Send the invite" is the
// action at the foot of the screen. It opens the kit, never the old Guest list.
for (const vp of [[390, 844], [1194, 834]]) {
  test(`the default shell · the owner's phone path: "Send the invite", then choosing guests, is the kit · ${vp[0]}`, async ({ page }) => {
    const sends = await boot(page, vp, LATE(), 'new');
    await expect(page.locator('h2').filter({ hasText: /^Send the invite\b/ }).first()).toBeVisible();
    const cta = page.getByRole('button', { name: 'Send the invite', exact: true });
    await expect(cta).toBeVisible();
    await cta.click();
    const invite = page.locator('[data-guests-kit="invite"]');
    await expect(invite).toBeVisible();
    await expect(page.getByRole('button', { name: /^Invite your guest list/ })).toHaveCount(0);
    await invite.locator('[data-open-send]').click();
    const send = page.getByRole('dialog', { name: 'Send the invite' });
    await expect(send).toBeVisible();
    await send.getByRole('button', { name: /^Send to one guest/ }).click();
    const one = send.locator('[data-one]');
    await expect(one).toBeVisible();
    await expect(one).toContainText('Avery Stone');
    await expect(one).toContainText('Casey Moore');
    await expect(page.locator(OLD_SEND)).toHaveCount(0);
    expect(sends).toEqual([]);
  });
}

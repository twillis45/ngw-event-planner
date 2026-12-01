// ─── THE SHIPPING APP REPORTS ITS OWN ACTIVATION FUNNEL ─────────────────────
//
// Stage 7's public gate is "instrumentation wired". It was wired in the sense
// that the transport worked and both keys shipped in the bundle — and wired in
// no other sense: 55 events were defined, hostv2 fired 7, and every activation
// event fired ONLY from the frozen CRA. The app that actually ships reported
// nothing about whether a host arrived, created, shared, or got a reply.
//
// This repo already named that shape, in untrackedIsNotPassing: a check that
// never RAN was being scored as a check that PASSED.
//
// HOW THIS ASSERTS WITHOUT WRITING ANYWHERE. lib/analytics disables PostHog on
// localhost (IS_LOCAL) and pushes every event to `window.__NGW_TRACK__`
// instead. So this drives the real UI down the real code path and reads what
// the app actually emitted — no stub standing in for the thing under test, and
// not one event reaching the production funnel.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

const boot = async (page, query = '?elegant=1') => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'test-two-days');
  });
  await page.goto(query);
  await settled(page);
};

const fired = (page) => page.evaluate(() => window.__NGW_TRACK__ || []);
const only = (log, name) => log.filter((e) => e.event === name);

test.describe('activation funnel — hostv2 emits it, not just the frozen CRA', () => {
  test('the tap itself is real, not a test-only fiction', async ({ page }) => {
    // If this ever goes quiet the rest of the file passes vacuously, which is
    // the failure mode a stubbed transport invites.
    await boot(page);
    const log = await fired(page);
    expect(Array.isArray(log)).toBe(true);
    expect(log.length).toBeGreaterThan(0);
  });

  test('a host arriving reports host_home_viewed exactly once', async ({ page }) => {
    await boot(page);
    const hits = only(await fired(page), 'host_home_viewed');
    expect(hits).toHaveLength(1);                       // not zero, and not twice
    expect(hits[0].page).toBe('host_shell_v2');
  });

  test('and it is not double-counted by a generic page_view', async ({ page }) => {
    // Two events for one arrival inflates the number every downstream rate
    // divides by, so the pairing is asserted as absent on purpose.
    await boot(page);
    expect(only(await fired(page), 'page_view')).toHaveLength(0);
  });

  test('sharing an invite reports the reach, and whether it can convert', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await page.addInitScript(() => { localStorage.setItem('ngw-hostv2-patch-test-two-days', JSON.stringify({ rsvpCode: 'activation-public-invite-code' })); });
    await page.route('https://e2e-mock.invalid/api/public/invite/**', route => route.fulfill({ status: 200, json: { ok: true, event: { id: 'test-two-days', rsvpCode: 'activation-public-invite-code' } } }));
    await boot(page);
    // 'Guests' is the rail's own label, read off the running app rather than
    // guessed — the previous guess made this spec fail on navigation and say
    // nothing about instrumentation.
    await openSectionByName(page, 'Guests');
    await settled(page);

    const share = page.getByRole('button', { name: 'Share the link', exact: true }).first();
    // Asserted, not skipped, for the reason above: a missing control must fail
    // this spec rather than excuse it.
    await expect(share).toBeVisible();
    await share.click();

    // Same async race the RSVP spec hit: shareInviteLink AWAITS navigator.share
    // or the clipboard write before it tracks, so `settled` can return with the
    // event still pending. Reading the log once made this flaky across
    // viewports — a different project failed on each run, which reads like a
    // layout bug and is really a timing one.
    await expect.poll(async () => only(await fired(page), 'invite_shared').length,
      { timeout: 8000 }).toBeGreaterThan(0);

    const hits = only(await fired(page), 'invite_shared');
    expect(hits.length).toBeGreaterThan(0);
    // rsvp_live is the difference between a link a guest can reply to and one
    // that reaches a dead end. A share that cannot convert must not read as one
    // that could.
    expect(hits[0]).toHaveProperty('method');
    expect(hits[0].rsvp_live).toBe(true);
  });

  test('a guest opening a real invite reports invite_viewed, once', async ({ page }) => {
    await boot(page, '?rsvp=test-two-days');
    await settled(page);
    // NO SELF-SKIP ON ZERO. The first cut skipped when nothing fired, which
    // meant disabling the instrumentation turned this test GREEN by vanishing
    // — 7 tests became 6 and the summary line still said passed. A gate that
    // can quietly excuse itself is not a gate; this repo's own harness carries
    // the same warning about 24 silent skips reading as 24 passes.
    // Guard on the surface resolving instead, which is the real precondition.
    await expect(page.locator('.inv2-ask, [class*=inv2]').first()).toBeVisible();
    const hits = only(await fired(page), 'invite_viewed');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toHaveProperty('event_type');
  });

  test('a guest replying reports the conversion, and whether it reached the host', async ({ page }) => {
    await boot(page, '?rsvp=test-two-days');
    await settled(page);
    // Asserted, not skipped — the third of these in this file. In a seeded boot
    // the invite always resolves (49/49 across every viewport), so a missing
    // name field means the invite page itself broke, and a skip would hide that
    // behind a green summary line.
    const name = page.getByLabel(/Your name/i).first();
    await expect(name).toBeVisible();
    // ORDER MATTERS, and not for a cosmetic reason: a value typed into the name
    // field before the invite finishes resolving is wiped by the re-render that
    // follows, so filling first and picking second submits an empty name and
    // the form refuses with "Add your name to send."
    //
    // The attendance chips are RADIOS in a radiogroup, not buttons, and picking
    // one only sets the answer — "Send my reply" appears afterwards and is what
    // actually submits. Asserting against the wrong role made this spec time out
    // on an empty locator while looking like a broken control.
    await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
    await settled(page);
    await name.fill('E2E Guest');
    await expect(name).toHaveValue('E2E Guest');
    await page.getByRole('button', { name: /Send my reply/i }).first().click();

    // Submitting is async — it writes an outbox entry and may attempt the RSVP
    // API before the event is emitted, so `settled` can return while the reply
    // is still in flight. Poll for the event rather than reading the log once
    // and concluding the instrumentation is dead.
    //
    // BUDGET RAISED 8s -> 30s (2026-10-03), measured rather than guessed. This
    // test takes 3.3-3.5s alone (6/6 runs) and blew the 8s ceiling in BOTH
    // matrix51 and matrix52 on [mobile], retry included — 9.2s each time. CI's
    // three shards never saw it, so the product is fine and the ceiling was
    // the defect: 8s is under three times the unloaded cost, which is no
    // headroom at all against four workers competing for a CPU.
    //
    // Raising a POLL ceiling is not the thing playwright.config.mjs warns
    // about. That warning is against a fixed waitForTimeout sleep, which pays
    // its full cost every run and still races; a poll returns the instant the
    // condition holds, so 30s costs this test nothing on the 3.3s path and
    // only ever spends the difference when the machine is genuinely loaded.
    //
    // It stays an ASSERTION on exactly one event. A wider budget must not
    // become a wider claim.
    await expect.poll(async () => only(await fired(page), 'invite_rsvp_submitted').length,
      { timeout: 30000 }).toBe(1);

    const hits = only(await fired(page), 'invite_rsvp_submitted');
    expect(hits).toHaveLength(1);
    expect(hits[0].rsvp).toBeTruthy();
    // `delivered` separates a reply the host can act on from one parked in this
    // browser's outbox. Collapsing them would overstate the conversion — on the
    // demo profile the RSVP API is off, so this is the common case, not an edge.
    expect(typeof hits[0].delivered).toBe('boolean');
    // The guest typed a real name into this form one line ago. It must not be
    // anywhere in what we emitted.
    expect(JSON.stringify(hits[0])).not.toMatch(/E2E Guest/);
  });

  // GATED 2026-11-02. This block used to read "NOT GATED HERE … hostv2 has no
  // create door reachable from a seeded boot," which was true on 2026-08-29.
  // The door exists now and two specs already walk it
  // (theCreationScreenSaysWhatToType, fiveNightsSurviveCreation); the gate
  // artifact's s7-created checkbox stayed open on the EVENT, not the door.
  // Same discipline as the rest of this file: a real host path, the app's own
  // emit, nothing stubbed — and the typed seed must not leak into the event.
  test('creating an event reports event_created once, as a first, without the words typed', async ({ page }) => {
    test.setTimeout(120000);
    // A clean device: no seeded event, so `is_first` has something to mean.
    await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
    await page.goto('./?elegant=1');
    await page.getByText(/Start my event/i).first().click();
    const SEED = 'crab feast aug 2027 40 people Annapolis backyard';
    await page.getByPlaceholder(/crab feast/i).first().fill(SEED);
    await page.getByText(/Put my plan together/i).first().click();
    await settled(page);
    await page.waitForTimeout(1500);

    const hits = only(await fired(page), 'event_created');
    expect(hits, 'event_created did not fire on a completed creation').toHaveLength(1);
    expect(hits[0].is_first, 'the first event on a clean device must report is_first').toBe(true);
    expect(typeof hits[0].event_type).toBe('string');
    // What was typed is a host's own words about their own party; the funnel
    // carries the playbook TYPE ("Crab Feast" is a type label, and the first
    // cut of this assertion wrongly flagged it) — never the town, the setting,
    // or the count.
    expect(JSON.stringify(hits[0])).not.toMatch(/Annapolis|backyard|40 people/i);
    // And the creation really happened — the emit is not a fiction over a
    // form that went nowhere.
    const customs = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')) || []; } catch { return []; } });
    expect(customs.length, 'no event was created, so the emit above measured nothing').toBe(1);
  });

  test('no funnel event ever carries PII', async ({ page }) => {
    // The module strips email/name/phone at capture, but a property named
    // something else carrying a person is the leak that survives that guard.
    await boot(page);
    for (const e of await fired(page)) {
      for (const k of Object.keys(e)) {
        expect(k).not.toMatch(/^(email|name|phone|guest|address)$/i);
      }
    }
  });
});

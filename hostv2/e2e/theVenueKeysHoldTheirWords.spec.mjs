// ─── WHERE IS IT?: EVERY KEY HOLDS ITS WORDS, AND THE KEYS LIGHT WHEN THEY ARE THE NEXT TAP (?neu=1; owner 12/30/2026) ───
// "A private home" spilled out of its key on a sideways iPad and a phone. And after an address was typed, none of the three
// was picked and nothing said to tap one, so Venue stayed "Open". Made-up event and address; nothing is sent.
import { test, expect, settled, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const EV = { id: 'e2e-vn-keys', recordKind: 'host_event', type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', guestMode: 'count',
  guestEstimate: 40, guestCountSource: 'host', totalBudget: 2400, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  venue: '', venueKind: '', venueCity: 'Anytown', venueState: 'MD' };
const ADDRESS = { ...EV, id: 'e2e-vn-keys-address', venue: '48 Juniper Hollow Rd, Fairview, MD 20000' };
const VPS = [[360, 780], [390, 844], [412, 915], [820, 1180], [1000, 570], [1024, 690], [1180, 820], [1210, 697], [1440, 900], [2560, 1440]];
const boot = async (page, [width, height], ev, theme = 'light') => {
  await page.setViewportSize({ width, height });
  await bootNeu(page, ev, { section: 'Venue', query: '&neu=1&theme=' + theme });
  await expect(page.locator('[data-vn-keys]:visible').first()).toBeVisible({ timeout: 15_000 });
  await settled(page);
};
// a key's words: its text and its mark all sit inside the key, none clipped
const spills = (els) => els.map((b) => {
  const k = b.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(b.querySelector('span'));
  const bad = [...range.getClientRects(), b.querySelector('.neu-light').getBoundingClientRect()].filter((r) => r.left < k.left - 0.5 || r.right > k.right + 0.5 || r.top < k.top - 0.5 || r.bottom > k.bottom + 0.5);
  return bad.length || b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 ? b.textContent + ' (' + Math.round(k.width) + 'x' + Math.round(k.height) + ')' : null;
}).filter(Boolean);
for (const vp of VPS) {
  test(`every Where is it? key holds its words: ${vp.join('x')}`, async ({ page }) => {
    await boot(page, vp, EV);
    const keys = page.locator('[data-vn-key]:visible');
    // every visible copy: the Venue page's, and Next step's beside it on a wide screen
    expect(await keys.count()).toBeGreaterThanOrEqual(3);
    expect(await keys.evaluateAll(spills), 'keys whose words spill').toEqual([]);
    expect(await keys.evaluateAll(narrow), 'words sized to themselves').toEqual([]);
    await page.screenshot({ path: `${process.env.SHOTS || 'test-results'}/venue-${vp.join('x')}.png` });
  });
}
// WHY IT SPILLED (owner's iPad, 12/30/2026, 1210x697): a label sized to itself let iOS keep the key at its one-line height. No browser here
// reproduces that, so the cause is held instead: the words' box is the key's own content width, at every size.
const narrow = (els) => els.map((b) => { const cs = getComputedStyle(b); const room = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const w = b.querySelector('span').getBoundingClientRect().width; return Math.abs(w - room) <= 1 ? null : b.textContent + ': ' + Math.round(w) + ' of ' + Math.round(room); }).filter(Boolean);
// the cue: each choice's light is the blue "now" light, breathing; it stops the moment one is picked
const cue = (els) => els.map((b) => { const l = b.querySelector('.neu-light'); return { now: l.classList.contains('is-now'), breathes: getComputedStyle(l).animationName === 'neu-led-fade', pressed: b.getAttribute('aria-pressed') }; });
for (const vp of [[390, 844], [1000, 570]]) {
  test(`with an address typed and no kind said, the three choices light as the next tap: ${vp.join('x')}`, async ({ page }) => {
    await boot(page, vp, ADDRESS);
    const keys = page.locator('[data-vn-where] [data-vn-key]:visible');
    await page.screenshot({ path: `${process.env.SHOTS || 'test-results'}/venue-address-${vp.join('x')}.png` });
    expect(await keys.evaluateAll(cue)).toEqual(Array(4).fill({ now: true, breathes: true, pressed: 'false' }));
    await keys.first().click(); await settled(page);
    expect((await page.locator('[data-vn-key]:visible').evaluateAll(cue)).filter((x) => x.breathes), 'still cued after a pick').toEqual([]);
  });
}
test('with nothing typed the field is the ask: no choice is cued', async ({ page }) => {
  await boot(page, [390, 844], EV);
  expect((await page.locator('[data-vn-key]:visible').evaluateAll(cue)).filter((x) => x.now || x.breathes)).toEqual([]);
});

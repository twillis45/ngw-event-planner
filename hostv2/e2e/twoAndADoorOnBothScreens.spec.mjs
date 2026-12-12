// ─── THIRTEEN STEPPERS, OR TWO AND A DOOR ────────────────────────────────────
//
// The same dietary control renders on two surfaces and they disagreed.
// Measured on the Santa Fe 80th: the food sheet showed "Vegetarian · Vegan ·
// + 11 more", the Calls editor showed all thirteen −/+ rows expanded. Thirteen
// steppers is most of a phone screen spent on questions nobody asked.
//
// Engine proof: src/lib/__tests__/thirteenSteppersOrTwoAndADoor.test.js. What
// is driven HERE is the thing jest cannot see — that both SCREENS now read it.
import { test, expect, settled, sheetSettled, openSectionByName, openPartMore, turnTo } from './fixtures.mjs';

const tapText = (page, src) => page.evaluate((s) => {
  const rx = new RegExp(s, 'i');
  // Inside the open sheet when there is one: the phone's pill has its own
  // "Plan" (owner ruling 4, 11/23/2026), and these taps mean the sheet's.
  const root = [...document.querySelectorAll('.sheet')].pop() || document;
  const el = [...root.querySelectorAll('button,[role="button"],a')]
    .find((x) => rx.test((x.innerText || x.textContent || '').trim()));
  if (!el) return null;
  el.click();
  return (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60);
}, src);
const bodyText = (page) => page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));

// The tags that must NOT be on screen until the door is opened: everything past
// the first two unanswered ones.
const FOLDED = ['Pescatarian', 'Gluten-free', 'Dairy-free', 'Nut allergy', 'Shellfish',
  'Halal', 'Kosher', 'Alcohol-free', 'Egg allergy', 'Soy allergy', 'Diabetic-friendly'];

const seed = async (page, dietCounts) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((d) => {
    const ev = {
      id: 'e2e-diet', name: 'Mom’s 80th', type: 'Birthday',
      date: '2027-06-17', endDate: '2027-06-21',
      isDestination: true, venueCity: 'Santa Fe', state: 'NM',
      guestMode: 'count', guestCount: 10, totalBudget: 4000,
      budget: [], vendors: [], guests: [],
      ...(d ? { dietCounts: d } : {}),
    };
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', 'e2e-diet');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, dietCounts);
  await page.goto('?elegant=1');
  await settled(page);
};

const openCalls = async (page, dietCounts) => {
  await seed(page, dietCounts);
  // Calls to make is a part page (the default since 12/1/2026); every call's
  // own editor, the dietary card among them, is on its ⋯ "Every call on one
  // page", one tap down (flip triage C3). openPartMore is a no-op on ?parts=old.
  await openSectionByName(page, 'Calls to make');
  await openPartMore(page, 'calls', 'Every call on one page');
  await sheetSettled(page);
};

test('(premise) the Calls screen really does carry the dietary steppers', async ({ page }) => {
  await openCalls(page, null);
  const t = await bodyText(page);
  expect(t).toMatch(/Allergies and dietary needs/i);
  expect(t).toMatch(/Vegetarian/);
});

test('THE FIX: Calls to make no longer dumps all thirteen', async ({ page }) => {
  await openCalls(page, null);
  const t = await bodyText(page);
  for (const tag of FOLDED) {
    // Each folded tag may still appear inside the "+ 13 more — ..." preview
    // line, so the check is that it is not a row of its own: a stepper row
    // renders the tag with its own −/+ controls and a count.
    expect(t).not.toMatch(new RegExp(tag + '\\s*−\\s*\\d+\\s*\\+'));
  }
  // The two that ARE offered still are.
  expect(t).toMatch(/Vegetarian\s*−\s*0\s*\+/);
  expect(t).toMatch(/Vegan\s*−\s*0\s*\+/);
});

test('the door is there, and it says what is behind it', async ({ page }) => {
  await openCalls(page, null);
  expect(await bodyText(page)).toMatch(/\+ 13 more/i);
});

test('opening the door brings the rest back', async ({ page }) => {
  // A fold that cannot be opened is a deletion.
  await openCalls(page, null);
  await tapText(page, '\\+ 13 more');
  await sheetSettled(page);
  const t = await bodyText(page);
  expect(t).toMatch(/Kosher\s*−\s*0\s*\+/);
  expect(t).toMatch(/Diabetic-friendly\s*−\s*0\s*\+/);
});

test('A COUNT IS AN ANSWER: an answered tag leads, however far down the list', async ({ page }) => {
  // Kosher sits 9th and would vanish behind a plain slice(0, 2). It is the
  // host's own input, so it must be on screen without opening anything.
  await openCalls(page, { Kosher: 3 });
  const t = await bodyText(page);
  expect(t).toMatch(/Kosher\s*−\s*3\s*\+/);
  expect(t).toMatch(/\+ 12 more/i);
});

test('NEGATIVE CONTROL: the food sheet still folds exactly as it did', async ({ page }) => {
  // The other half of "one rule, both surfaces" — the screen that was already
  // right must not have changed.
  await seed(page, null);
  await tapText(page, "what you.?re serving|dietary needs on the food plan");
  await sheetSettled(page);
  // DIETARY NEEDS MOVED TO THE PLAN TAB (2026-09-24). The spread sheet split
  // into Plan / Bringing / Shop, and the planning rows — Your choices, Dietary
  // needs, How it's sourced — left the shopping tab, which is what stopped it
  // being seven stacked blocks deep before the first grocery. The sheet opens
  // on Shop, so the door is one tap further in. The fold behavior this test
  // guards is unchanged; only the route to it moved.
  await tapText(page, '^Plan$');
  await page.waitForTimeout(600);
  await settled(page);
  await tapText(page, 'Dietary needs');
  await sheetSettled(page);
  const t = await bodyText(page);
  expect(t).toMatch(/Vegetarian/);
  // MEAL TYPES APART (owner, 12/12/2026): Vegetarian, Vegan and Pescatarian are
  // their own group, always shown; the allergies keep two and a door, so the
  // door counts the 12 allergy tags less the two shown.
  expect(t).toMatch(/Meal types\s*Vegetarian\s*−\s*0\s*\+\s*Vegan\s*−\s*0\s*\+\s*Pescatarian/);
  expect(t).toMatch(/\+ 10 more/i);
});

// Owner's phone, 11/19/2026 (9:09 PM): "Copy and counters clipped." With two
// tags answered, the door read "+ 9 more — Gluten-free · Dairy-free · Nut
// allergy · Halal …" on ONE line it could not wrap (.mini is nowrap), so the
// card grew past the screen and every + button, the "noted" button and the
// note under them were cut off at the right. Measured at 390 and 412 wide.
for (const width of [390, 412]) test(`at ${width}px nothing in the dietary card runs off the screen`, async ({ page }) => {
  await openCalls(page, { Pescatarian: 1, Shellfish: 1 });
  await turnTo(page, { width, height: 900 });
  const over = await page.evaluate(() => {
    const noted = [...document.querySelectorAll('button')].find((b) => /That’s everyone — noted/.test(b.innerText || ''));
    const card = noted && noted.closest('.hc-row');
    if (!card) return ['no card'];
    const vw = document.documentElement.clientWidth;
    return [...card.querySelectorAll('button, p, span')]
      .filter((el) => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().right > vw + 0.5)
      .map((el) => (el.getAttribute('aria-label') || el.innerText || el.tagName).trim().slice(0, 40));
  });
  expect(over, 'past the right edge of the screen').toEqual([]);
});

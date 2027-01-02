// ─── STEPS HER ANSWERS ADD (wave 3 batch 6: J5, 4.11, 4.13, J1, W23) ─────────
// One copy each, added to any plan's checklist when her answers call for it. The words are the owner's (approved 12/31/2026,
// owner/wave3/WORDING.md Part 3). A step the plan already has its own row for is not said twice (`has`). PURE: facts in, rows out.

// Where each step's work is done (lib/stepTarget vocabulary). A saved row keeps only its id, so the table is what finds it again.
export const HOST_STEP_TARGETS = Object.freeze({
  'hs-allergy': 'allergy', 'hs-tell-cook': 'allergy-list', 'hs-kids-food': 'spread', 'hs-kids-activity': 'day', 'hs-kids-watch': 'assign',
  'hs-cold-plan': 'day', 'hs-cold-guests': 'updates', 'hs-size-tables': 'space', 'hs-size-security': 'place-rules',
  'hs-size-restrooms': 'place-rules', 'hs-after-followup': 'updates', 'hs-after-expenses': 'money', 'hs-after-pay': 'vendors',
  'hs-after-borrowed': 'borrowed', 'hs-after-helpers': 'assign', 'hs-after-thanks': 'updates', 'hs-after-rentals': 'vendors-tab',
  'hs-after-photos': 'album',
});

// The facts that finish a step by themselves: only where the record is everything the step asks (owner, 12/27/2026).
export const HOST_STEP_FACTS = Object.freeze({ 'hs-allergy': ['allergies-noted'] });

// A row saved before the allergy step was split (owner, 1/2/2027) and ticked: her tick covered telling the cook, so it keeps
// its words and no second step is asked.
export const toldWithAsk = (t) => !!(t && t.done) && String(t.id || '').endsWith('-hs-allergy') && /tell whoever is cooking/i.test(String(t.task || ''));

const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

export function hostStepsFor(f) {
  const out = [];
  const add = (key, lead, title, under = '', o = {}) => {
    // A step for after the day is covered only by a row on or after the day: "before you pay" pays nobody afterwards.
    if (o.has && ((lead > 0 ? f.shownAfter : f.shown) || []).some((t) => o.has.test(t))) return;
    out.push({ key, lead, title, under, target: HOST_STEP_TARGETS[`hs-${key}`], phase: o.phase || 'planning', sources: o.sources || null });
  };
  // J5: ask about allergies, before shopping; then tell the cook, unless nobody has one (split: owner, 1/2/2027).
  if (f.food) add('allergy', -14, 'Ask about food allergies', 'Ask before you shop. The most common are milk, eggs, fish, shellfish, tree nuts, peanuts, wheat, soy and sesame.', { has: /allerg/i, phase: 'food', sources: ['usda-big-9'] });
  if (f.food && !f.noAllergy && !f.toldWithAsk) add('tell-cook', -14, 'Tell whoever is cooking', '', { has: /allerg/i, phase: 'food' });
  // 4.11: kids on the count.
  if (f.kids > 0) {
    add('kids-food', -14, 'Plan food the kids will eat', `${f.kids} ${f.kids === 1 ? 'kid is' : 'kids are'} on your count.`, { has: /\b(kid|child)[^.]{0,30}\b(food|menu|plate|meal|snack)|\b(food|menu|meal|snack)[^.]{0,30}\b(kids?|children)\b/i, phase: 'food' });
    add('kids-activity', -7, 'Set up something for the kids to do', 'One easy thing they can come and go from.', { has: /\b(kids?|children)\b[^.]{0,30}\b(activit|game|craft|station|corner)|\b(activit|game|craft)[^.]{0,30}\b(kids?|children)\b/i });
    add('kids-watch', -1, 'Name an adult to watch the kids', `Take turns${f.solemn ? '' : ', so no one misses the party'}. If there is water, whoever is watching stays off the phone and does not drink.`, { has: /water watcher|adult[^.]{0,30}watch/i, sources: ['cdc-drowning'] });
  }
  // 4.13: cold, outdoors.
  if (f.cold) {
    add('cold-plan', -7, 'Plan for the cold', 'Have a warm place to go inside, and something hot to drink.', { has: /warm place/i, sources: ['ready-winter'] });
    if (f.saidOutside) add('cold-guests', -3, 'Tell guests to dress warmly', 'It will be cold, and we’ll be outside. Wear layers.', { sources: ['ready-winter'] });
  }
  // J1: the size of the party.
  if (f.tables) add('size-tables', -14, 'Count the tables and chairs', `${f.guests} guests at ${f.seats} to a table is ${f.tables} tables.`);
  if (f.big && f.place) {
    add('size-security', -45, `Ask ${f.place} about security`, `Ask if they need it for ${f.guests} guests, and who arranges it.`);
    add('size-restrooms', -45, `Ask ${f.place} if there are enough restrooms`, `Give them your count of ${f.guests}.`);
  }
  // W23: after the day. Each only if it applies; mourning and work get their own short lists.
  const THANKS = /thank/i;
  const PAY = /\b(pay(?! back)|settle)\b|\bbalance/i;
  const owed = (f.owed || []).map((v) => `${v.name}: ${money(v.amount)}.`).join(' ');
  if (f.work) {
    add('after-followup', 1, 'Send the follow-up', '', { has: /follow[- ]?up|minutes|recap|action.item/i });
    add('after-expenses', 3, 'File the expenses', '', { has: /expense|receipt|reimburse/i });
    if (owed) add('after-pay', 3, 'Pay what is still owed', owed, { has: PAY });
  } else if (f.solemn) {
    if (f.borrowed) add('after-borrowed', 1, 'Return what was borrowed', '', { has: /return[^.]{0,40}borrow|wash and return/i });
    if (owed) add('after-pay', 3, 'Pay what is still owed', owed, { has: PAY });
    if (f.helpers) add('after-helpers', 7, 'Thank those who helped, if you wish', 'Someone else can do this for you.', { has: THANKS });
  } else {
    if (f.guests > 1 && !f.trip) add('after-thanks', 2, 'Thank the people who came', 'A short note is enough.', { has: /thank[- ]?(you|each|the guests|everyone)/i });
    if (f.helpers) add('after-helpers', 2, 'Thank the people who helped', 'By name.', { has: /thank[^.]{0,40}(help|did the work|cook|volunteer)/i });
    if (f.rented) add('after-rentals', 1, 'Return the rentals', 'Check the time on the contract.', { has: /return[^.]{0,30}\brentals?\b|\brentals?\b[^.]{0,30}(return|stacked)|\b(collect|pack)[^.]{0,20}\brentals\b/i });
    if (f.borrowed) add('after-borrowed', 1, 'Return what you borrowed', '', { has: /return[^.]{0,40}borrow|wash and return/i });
    if (owed) add('after-pay', 3, 'Pay what is still owed', owed, { has: PAY });
    if (f.guests > 1) add('after-photos', 3, 'Share the photos', 'One link for everyone.', { has: /photo|album/i });
  }
  return out;
}

// A big "Up next" line shows a shared step's title, with its words underneath (review w3-b6 item 5).
export function stepHead(t) {
  const s = String((t && (t.task || t.title)) || '');
  const i = /-hs-/.test(String((t && t.id) || '')) ? s.indexOf(': ') : -1;
  return i < 0 ? { head: s, under: '' } : { head: s.slice(0, i), under: s.slice(i + 2) };
}

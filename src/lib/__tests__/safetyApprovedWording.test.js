// The owner's approved safety wording (12/31/2026, owner/live-safety/WORDING.md): the live
// app and the preview say the same sentences, each shared one from sharedSafety.js.
import { ALL_PLAYBOOKS, playbookRisks } from '../playbooks';
import * as S from '../playbooks/sharedSafety';

const strings = (o, out = []) => {
  if (typeof o === 'string') out.push(o);
  else if (o && typeof o === 'object') Object.values(o).forEach((v) => strings(v, out));
  return out;
};
const said = ALL_PLAYBOOKS.map((p) => ({ type: p.type, text: strings(p).join('\n') }));
const of = (type) => said.find((p) => p.type === type).text;

test('the shared lines are the approved words', () => {
  expect(S.PUT_FOOD_AWAY).toBe('Leftovers in the fridge or on ice within 2 hours of the food going out (1 hour above 90°F). Pack to-go plates by then.');
  expect(S.TOSS_LATE).toBe('toss anything perishable left out over 2 hours (1 hour above 90°F)');
  expect(S.PUT_REST_AWAY).toBe(`Put away dessert and later dishes: ${S.TOSS_LATE}.`);
  expect(S.KEEP_COLD).toBe('keep it cold until guests arrive');
  expect(S.NO_ROOF).toBe('under any roof, canopy, carport, pavilion, deck or garage');
  expect(S.FIRE_CALL_LINE).toBe('If it catches fire, get everyone away and call 911 now.');
  expect(S.CHARCOAL_LINE).toBe("Never burn charcoal indoors, in a garage or near a doorway: it gives off carbon monoxide you can't smell.");
  expect(S.BURN_LINE).toBe('Cool a burn under running water and get care.');
  expect(S.COFFEE_LINE).toBe("Coffee won't sober anyone up; only time does.");
  expect(S.ALLERGY_REACTION_LINE).toBe('At the first sign of a severe reaction, use their epinephrine and call 911.');
});

const APPROVED = {
  'Get-Together': ['kids and pets 3 feet back. Scrape the grease first and never leave it lit and alone', 'Pop the canopy or move indoors, and tell guests that morning.', `The grill never goes ${'under any roof, canopy, carport, pavilion, deck or garage'}; if it rains, use the oven.`, 'Keep meat and fish cold until they hit the grill; check your fuel'],
  'The Cookout': ['Pop the canopies or move the spread indoors, and tell the family that morning.', 'if it rains, use the oven. The function still happens.', 'Foil pans and to-go containers out so everybody can make a plate', 'Sides out, grill going for seconds, to-go containers out'],
  'Crab Feast': ['The steam pot never goes under any roof', 'a little rain never stopped a crab feast'],
  'Crawfish Boil': ['If it only boils over, cut the propane, step back', 'Cool a burn under running water and get care.'],
  'Low Country Boil': ['fill the pot two-thirds at most and stay with it', 'The burner never goes under any roof', 'If the burner flares or anything catches fire, get everyone away and call 911 now.', "if it's a washout, use the rain date", 'Cover the table and set a rain date.'],
  'Fish Fry': ['Fry on level ground 10+ feet from the house, never under any roof', 'If the oil flares or catches fire, get everyone away and call 911 now.', 'Never overfill it or leave it alone.'],
  'Thanksgiving Hosting': ['Pack leftovers within 2 hours of serving (1 hour above 90°F), and send everyone home with a plate', 'Casseroles come out now, one hour before they go in', 'Mash done and held warm', 'Carve, sauce boats out, grazing food back somewhere cold'],
  'Ethiopian Coffee Ceremony': ['Set the brazier somewhere steady and heatproof', 'warn smoke-sensitive guests; keep incense light.', 'then bring the jebena in to pour', 'If smoke builds up, stop, open doors and windows, run fans, finish outdoors. Never silence a detector.', 'A censer'],
  'Dinner Party': ["Ask what they can't eat and check dishes and labels together.", "The veg main may work, but isn't safe for every allergy.", 'keep meat and fish cold until they cook'],
  'Holiday Party': ["The veg + GF station isn't safe for every allergy.", 'A nice way to close the night.'],
  'New Year’s Eve Party': ['Water out all night.'],
  'Juneteenth Cookout': ['nothing perishable out past 2 hours (1 hour above 90°F), so set a toss time'],
  Housewarming: ['The board: keep it cold until guests arrive'],
  'Bachelorette Party': ['grazing table + bar set, cocktail dispenser out. Food: keep it cold until guests arrive', 'calls last call an hour before the end'],
  'Day Party': ['Finish garnishes; plate the grazing platters and keep them cold'],
  'Engagement Party': ['set app trays for batch baking'],
};

test('the shared grill risk is the approved words', () => {
  const grill = S.SHARED_SAFETY_RISKS.find((r) => r.id === 'r_shared_grill_fire');
  expect(grill.mitigation).toBe('Set the grill well away from the house, deck railings and branches, kids and pets 3 feet back. Stay with it while lit; lid on a grease fire, never water, and if it spreads, get everyone away and call 911 now.');
});

test('a hall or a park is not told to use her fridge', () => {
  expect(S.putAwayLine('home')).toBe(S.PUT_FOOD_AWAY);
  expect(S.putAwayLine('park')).toBe('Leftovers on ice within 2 hours of the food going out (1 hour above 90°F). Pack to-go plates by then.');
});

test.each(Object.entries(APPROVED))('%s says the approved sentences', (type, lines) => {
  const t = of(type.replace('’', "'"));
  expect(lines.filter((l) => !t.includes(l))).toEqual([]);
});

test('no playbook keeps the old words', () => {
  const OLD = /does not sober|If it looks severe|charcoal disc or|call last call early|never goes under a canopy|Ask the guest what they cannot eat/i;
  expect(said.filter((p) => OLD.test(p.text)).map((p) => `${p.type}: ${p.text.match(OLD)[0]}`)).toEqual([]);
});

test('a cooking-fire risk names the call once', () => {
  const twice = [];
  ALL_PLAYBOOKS.forEach((p) => (playbookRisks({ type: p.type, guestCount: 20, foodChoices: {} }) || { items: [] }).items.forEach((r) => {
    if ((String(r.mitigation).match(/call 911/g) || []).length > 1) twice.push(`${p.type} ${r.id}: ${r.mitigation}`);
  }));
  expect(twice).toEqual([]);
});

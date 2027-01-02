// THE MENU, SAID FROM THE LIST (1/2/2027). The menu step shows what playbookFoodPlan already plans to buy: there is no second menu record,
// and every change goes back through the list's own fields (foodSwap, foodSkip, foodAdd).
import { getPlaybook, normalizeAlternative } from './playbooks';
import { isPorkLine } from './dietAlternatives';

const short = (item) => normalizeAlternative(item).name;
const NOUNS = ['vegetarian', 'vegan', 'pescatarian']; // the rest describe a guest: "2 kosher guests"
const plural = (word, n) => (n === 1 ? word : word + 's');
/** "2 vegetarians"; a mixed table reads "3 vegan and vegetarian guests". */
const whoFor = ({ forN, forGroups }) => (forGroups.length === 1
  ? `${forN} ${NOUNS.includes(forGroups[0]) ? plural(forGroups[0], forN) : plural(forGroups[0] + ' guest', forN)}`
  : `${forN} ${forGroups.slice(0, -1).join(', ')} and ${forGroups[forGroups.length - 1]} ${forN === 1 ? 'guest' : 'guests'}`);

export function menuOnCard(event, plan) {
  const pb = getPlaybook(event && event.type) || {};
  const list = (plan && plan.list) || [];
  const course = (name) => new Set(((pb.courses || []).find(([c]) => c === name) || [null, []])[1]);
  const mainIds = course('The main');
  const sideIds = course('The sides');
  const parentOf = (id) => ((pb.purchases || []).find((p) => p.id === id) || {}).partOf;
  const live = list.filter((l) => l && !l.skipped);
  const mainLine = list.find((l) => mainIds.has(l.id)) || null;
  const veg = live.find((l) => l.id === 'diet-veg');
  const swapped = mainLine && mainLine.swappedFrom ? short(mainLine.swappedFrom) : null;
  // Owner 1/2/2027: where the rule removed a pork dish she picked, the card says so, never under a pork dish still on the list (her own "Glazed ham").
  const off = live.some((l) => isPorkLine(l.item)) ? [] : (plan && plan.porkOffFor) || [];
  return {
    porkOff: off.length ? `Pork is off the menu for your ${off.join(' and ').toLowerCase()} guests.` : '',
    mains: live.filter((l) => mainIds.has(l.id) || (l.added && l.main)).map((l) => (l.added ? l.item : short(l.item))),
    forLines: live.filter((l) => l.forN).map((l) => ({ who: whoFor(l), dishes: l.dishes })),
    vegan: (veg && veg.veganWords) || '',
    sides: live.filter((l) => sideIds.has(l.id) || sideIds.has(parentOf(l.id))).map((l) => short(l.item)),
    also: live.filter((l) => l.added && !l.main && l.group === 'Food').map((l) => l.item),
    canChange: !!mainLine,
    mainId: mainLine ? mainLine.id : null,
    mainSkipped: !!(mainLine && mainLine.skipped),
    original: mainLine ? short(mainLine.swappedFrom || mainLine.item) : null,
    swappedFrom: swapped,
    alternatives: mainLine ? (mainLine.alternatives || []).map(short).filter((n) => n !== short(mainLine.item)) : [],
  };
}

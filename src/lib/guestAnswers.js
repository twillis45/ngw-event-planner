// HER TWO GUEST ANSWERS, CHECKED (wave 3 batch 6: 3.s4, 4.J1). Words: the owner's, approved 12/31/2026. PURE.
import { countEdit, kidsEdit } from './guestEdits';
import { guestCountFor } from './guestCountFor';

const CHILD_PARTY = {
  Birthday: ['age_band', ['A first birthday', 'A child, 2 to 12', 'A teen']],
  'Halloween Party': ['audience', ['Kids party', 'Trunk-or-treat — driveway and street']],
};
export function isChildsParty(event) {
  const ev = event || {};
  const c = CHILD_PARTY[ev.type];
  return !!c && c[1].includes(String((ev.foodChoices || {})[c[0]] || ''));
}

const kidsOnList = (ev) => {
  if (ev.guestMode === 'count') return Math.max(0, Math.round(Number(ev.kidsCount) || 0));
  return (Array.isArray(ev.guests) ? ev.guests : []).filter((g) => g && !/^no$|declin/i.test(String(g.rsvp || ''))).reduce((s, g) => s + Math.max(0, Number(g.kids) || 0), 0);
};

/** "Adults only" against kids on the count, or a child's party. Null when they agree. Neither answer is changed for her. */
export function adultsOnlyConflict(event) {
  const ev = event || {};
  if (ev.kidsPolicy !== 'adults_only') return null;
  const welcome = { label: 'Welcome kids', edit: () => kidsEdit('kids_welcome') };
  if (isChildsParty(ev)) return { text: 'Your invite says adults only, but this party is for a child.', fixes: [welcome] };
  const kids = kidsOnList(ev);
  if (!kids) return null;
  const takeOff = () => {
    if (ev.guestMode === 'count') {
      const count = Math.max(0, (Number(guestCountFor(ev).count) || 0) - kids);
      const ed = countEdit(ev, count);
      return { patch: { ...ed.patch, kidsCount: 0 }, msg: ed.msg };
    }
    return { patch: { guests: ev.guests.map((g) => (g && Number(g.kids) > 0 ? { ...g, kids: 0 } : g)), kidsCount: 0 }, msg: 'Kids are off the count.' };
  };
  return { text: `Your invite says adults only, but you counted ${kids} ${kids === 1 ? 'kid' : 'kids'}.`, fixes: [welcome, { label: 'Take kids off the count', edit: takeOff }] };
}

export const AGE_GROUPS = [['under13', 'Under 13'], ['teens', 'Teens'], ['adults', 'Adults'], ['elders', 'Elders']];
export const ageCount = (event, key) => Math.max(0, Math.round(Number((((event || {}).ageGroups) || {})[key]) || 0));

/** Set one group. Optional, never guessed: a group at zero is dropped. */
export function ageGroupEdit(event, key, n) {
  const next = { ...((event || {}).ageGroups || {}) };
  const v = Math.max(0, Math.round(Number(n) || 0));
  if (v) next[key] = v; else delete next[key];
  const label = (AGE_GROUPS.find(([k]) => k === key) || [key, key])[1];
  return { patch: { ageGroups: next }, msg: `${label}: ${v}.` };
}

/** The line when the groups add to more than the count, or ''. */
export function ageGroupsOver(event) {
  const sum = AGE_GROUPS.reduce((s, [k]) => s + ageCount(event, k), 0);
  const count = Number(guestCountFor(event || {}).count) || 0;
  return count && sum > count ? `That’s ${sum}, but you’re planning for ${count}. Change a group or the guest count.` : '';
}

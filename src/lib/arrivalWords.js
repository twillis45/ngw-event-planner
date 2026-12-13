// arrivalWords — what the time and the day's list call "arriving", by WHO arrives (owner 12/13/2026). A LEAF: no imports,
// because eventWhen (which uses it) is on the guest invitation's path and must not pull the playbook engine.
// Mirrors the playbooks' `meta.arrivers` ('you' on a couples trip, 'everyone' on a group trip): a trip has no doors and no guests.
const WHO = (ev) => {
  const t = String((ev && ev.type) || '');
  if (/couple/i.test(t) && /trip/i.test(t)) return 'you';
  if (/^group trip$/i.test(t)) return 'everyone';
  return null;
};

export function arrivalWords(event) {
  const who = WHO(event);
  if (who === 'you') return { time: 'You arrive', field: 'you arrive:', aria: 'What time you arrive', dayList: 'Before you arrive' };
  if (who === 'everyone') return { time: 'Everyone arrives', field: 'everyone arrives:', aria: 'What time everyone arrives', dayList: 'Before everyone arrives' };
  return { time: 'Doors', field: 'guests arrive:', aria: 'What time guests arrive', dayList: 'Before guests arrive' };
}

// A Thanksgiving Hosting event with every call answered, for the specs that mean "the choices are settled". Not a spec.
// ONE copy (guarded by test/thanksgivingSettledSeed.test.mjs): a call the playbook starts asking is added HERE, once.
// A spec that wants one call left open names it: thanksgivingSettled(['drinks']).
export const THANKSGIVING_SETTLED = {
  hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
  turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone',
  diets_table: 'Nobody — the traditional menu works for everyone', // asked since 12/13/2026
  drinks: 'Wine with dinner, sparkling cider for everyone', // asked since 11/26/2026
  service_style: 'Sit-down — everyone at the table',
  serve_time: 'Late afternoon, around 4 or 5',
  overnight_guests: 'No — everyone is local',
};
export const thanksgivingSettled = (leaveOpen = []) =>
  Object.fromEntries(Object.entries(THANKSGIVING_SETTLED).filter(([id]) => !leaveOpen.includes(id)));

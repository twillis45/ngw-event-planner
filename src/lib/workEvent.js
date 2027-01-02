// A WORK EVENT IS THANKED LIKE ONE (owner, 2.9, 12/31/2026). On its own, not in lib/solemn: the invite a guest opens loads
// solemn, and these names are the playbooks' (guestPayloadGate keeps them off that page).
const WORK_TYPES = new Set(['Board Meeting', 'Conference', 'Client Dinner', 'Team Retreat']);
export function isWorkEvent(event) { return WORK_TYPES.has(String((event && event.type) || '')); }

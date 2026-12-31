// ─── ON THE DAY, "LATE" IS WHAT SHE CAN STILL DO (owner 12/30/2026, "trim late list") ─────────────────
// The Calendar keeps every late item. The event day's list keeps only the ones a host can still act on with the day under way:
//   step     hands-on work (HANDS_ON phases) that was due in the last DAY_LATE_REACH days; a step she typed herself stays,
//            and so does a safe-ride step, whatever its phase or date (owner 12/31/2026)
//            A step its playbook marks `protects` (a child, water, fire, food, a safe ride, an alcohol cutoff or ID check,
//            a diet, heat or storm) is never dropped, and its row is its own words, never cut
//            A `weather` step counts only while the plan may be outdoors: not when she said indoors or the place is an indoor one
//   vendor   what the vendor needs today: when, where, who, how many, power, cleanup and pickup
//   decision only allergies and diets (a plate can still be changed)
//   money    a vendor's deposit or balance (not a lodging date that has passed)
//   send     the day's details to guests
// Invitations, replies, bookings, ordering ahead and planning choices drop out. `hidden` says which and why.
import { lateItems } from './planCalendar';
import { getPlaybook, playbookChecklist } from './playbooks';
import { mayBeOutdoors } from './placeIntelligence';
import { venueFor, OUTDOOR_PLACE_KINDS } from './venueFor';
import { shortStepName, SAFE_RIDE, SHORT_NAME } from './dayOfEdits';

export const DAY_LATE_REACH = 7;
const HANDS_ON = new Set(['shopping', 'purchasing', 'preparation', 'food', 'beverage', 'setup', 'prep', 'decor', 'safety', 'photo', 'payment']);
const VENDOR_TODAY = new Set(['arrival_time', 'delivery_time', 'delivery_window', 'setup_window', 'setup_time', 'setup_location', 'venue_access', 'access_time',
  'day_of_contact', 'final_guest_count', 'final_count', 'headcount', 'power_plan', 'cleanup', 'pickup_window', 'pickup_schedule']);

// Only a plan known to be indoors: her answer, or an indoor kind of place. Unknown keeps the step.
function indoors(event) {
  if (mayBeOutdoors(event)) return false;
  if (event.indoorOutdoor === 'indoor') return true;
  const kind = venueFor(event).placeKind;
  return !!kind && kind !== 'home' && !OUTDOOR_PLACE_KINDS.includes(kind);
}

function whyNot(item, phaseOf, protective) {
  switch (item.kind) {
    case 'task': {
      const phase = phaseOf.get(item.stepId);
      if (!phase) return null;   // her own step: not ours to judge
      if (protective.has(item.stepId) || SAFE_RIDE.test(item.label)) return null;
      if (!HANDS_ON.has(phase)) return 'not hands-on work for the day';
      return item.lead >= -DAY_LATE_REACH ? null : `due more than ${DAY_LATE_REACH} days before`;
    }
    case 'vendor': return VENDOR_TODAY.has(item.promiseKey) ? null : 'vendor paperwork or planning';
    case 'call': return /allerg|diet/i.test(String(item.decisionId)) ? null : 'a planning choice';
    case 'money': return String(item.id).startsWith('stay-') ? 'a lodging date that has passed' : null;
    case 'send': return item.id === 'send-details' ? null : 'a message the day has passed';
    case 'replies': return 'replies are not chased on the day';
    default: return null;
  }
}

/** { rows: [{ ...item, name, short, safety }], hidden: [{ label, why }] } from calendarItems' own late rows. */
export function dayLate(event, items, today) {
  const phaseOf = new Map();
  try { for (const r of playbookChecklist(event) || []) if (r && r.phase) phaseOf.set(String(r.id), r.phase); } catch { /* no playbook: her steps stand */ }
  const protective = new Set(((getPlaybook(event.type) || {}).tasks || []).filter((t) => t.protects && !(t.protects === 'weather' && indoors(event))).map((t) => `pbt-${event.id}-${t.id}`));
  const rows = []; const hidden = [];
  for (const i of lateItems(items, today)) {
    const why = whyNot(i, phaseOf, protective);
    if (why) { hidden.push({ label: i.label, why }); continue; }
    let s = i.kind === 'task' ? shortStepName(i.label) : { name: i.label, short: true };
    if (i.kind === 'task' && protective.has(i.stepId)) {
      const name = i.label.trim().replace(/\.$/, '');
      s = { name, short: name.length <= SHORT_NAME, safety: true };
    }
    rows.push({ ...i, name: s.name, short: s.short, safety: !!s.safety });
  }
  return { rows, hidden };
}

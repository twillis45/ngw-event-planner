// ─── A PART FINISHES, AND HANDS OVER (owner, 12/9/2026: "the main purpose of
// this app is to get the host from A to Z … make sure that if they need holding
// hands … to go to the next step, that it's evident"; then "warmth … I wasn't
// talking about color": human wording, a quiet moment when a part finishes,
// people's names instead of counts). Canvas: WM1 (Food is done → the next part),
// WM5 (the words, before and after); the pattern is GI11's (Guests locked →
// Food lit).
//
// Words only from the plan's own state: who is bringing a dish is the one
// record (event.foodOwner, read through bringingRows), the list's counts are
// the food plan's, and "next" is the engine's lead, never a guess. Nothing is
// said that the plan does not hold (no "everyone's fed": that is the day's to
// say, not the plan's).
import { rsvpState } from '@app/lib/rsvp';
import { moneyText } from '@app/lib/moneyFigures';
import { EAT_OUT } from '@app/lib/stayTypes';

/** The names and dishes friends are bringing, at most `max`, and how many more. */
export function bringersLine(rows, max = 3) {
  const named = (rows || []).filter((r) => r && typeof r.broughtBy === 'string' && r.broughtBy.trim());
  const shown = named.slice(0, max).map((r) => ({ who: r.broughtBy.trim(), what: String(r.short || r.item || '').trim().toLowerCase() }));
  return { shown, more: Math.max(0, named.length - shown.length) };
}

/** Food's done card: { title, line, bringers, next } from the page's state. */
export function foodDoneCopy({ s, rows, lead }) {
  const st = s || {};
  const allBought = st.lines > 0 && st.bought >= st.lines;
  const line = st.noKitchen ? `Every step is done. On this trip ${EAT_OUT}.`
    : allBought ? 'Every step is done, and everything on the list is bought.'
    : 'Every step is done.';
  const next = lead && lead.title ? { title: String(lead.title), reason: lead.reason ? String(lead.reason) : '' } : null;
  return { title: 'That’s the food.', line, bringers: bringersLine(rows), next };
}

const nextOf = (lead) => (lead && lead.title ? { title: String(lead.title), reason: lead.reason ? String(lead.reason) : '' } : null);

/** Venue's done card. Says only what venueFor and the path hold: whether the place is
 *  booked or a home (nothing to book). It does NOT say the name: the page's hero is the
 *  one place the place is named (12/18/2026), and the card sits right under it. */
export function venueDoneCopy({ s, lead }) {
  const st = s || {}; const vf = st.vf || {};
  const named = !!String(vf.name || vf.display || '').trim();
  const where = named ? (vf.isHome ? 'It’s set, and there’s nothing to book.' : st.booked ? 'It’s set and booked.' : 'It’s set.') : 'Every step is done.';
  return { title: 'That’s the place.', line: where + ' Invites, maps and the weather read from it.', bringers: { shown: [], more: 0 }, next: nextOf(lead) };
}

/** Money's done card (owner 12/10, "can we make it clear?"): what "done" means
 *  in money words, from the money model's own figures (moneyText), never a
 *  bare "every step is done". The budget against what it should cost, then
 *  what's spent, then whether a vendor is owed. */
export function moneyDoneCopy({ s, lead }) {
  const st = s || {};
  const mf = st.mf || null;
  const fig = (k) => (mf ? moneyText(mf, k) : null);
  const parts = [];
  if (mf && st.isSet && st.expected > 0) parts.push('Your ' + fig('planned') + ' budget covers what it should cost (' + fig('expected') + '), with ' + fig('headroom') + ' to spare.');
  if (mf && st.spent > 0) parts.push(fig('spent') + ' spent so far.');
  parts.push(Number(st.owed) > 0 ? '' : 'Nothing is owed to a vendor.');
  const line = parts.filter(Boolean).join(' ') || 'Every step is done.';
  return { title: 'Your money is on track.', line, bringers: { shown: [], more: 0 }, next: nextOf(lead) };
}

/** Hiring's done card (canvas HO3, "Hiring is done · hands over"): every hired
 *  vendor by name with the status word the page already shows (`said`). Says
 *  "nothing still to pay" only when no deposit is owed. */
export function hiringDoneCopy({ hired, said, owed, lead }) {
  const list = (hired || []).filter(Boolean);
  const say = typeof said === 'function' ? said : (x) => String(x || '');
  const shown = list.slice(0, 3).map((v) => ({ who: String(v.name || v.category || 'Unnamed').trim(), what: String(say(v.status) || '').toLowerCase() }));
  const n = list.length;
  const line = (n === 1 ? 'The one vendor you’re hiring is locked in.' : n === 2 ? 'Both vendors you’re hiring are locked in.' : 'All ' + n + ' vendors you’re hiring are locked in.') + (Number(owed) > 0 ? '' : ' Nothing is still to pay up front.');
  return { title: 'Everyone you’re hiring is set.', line, bringers: { shown, more: Math.max(0, n - shown.length) }, next: nextOf(lead) };
}

/** Space's done card (canvas HO4): who is helping by name with their part, and
 *  borrowed things only when there are any still to go back. */
export function spaceDoneCopy({ helpers, borrowed, lead }) {
  const hs = (helpers || []).filter((h) => h && String(h.helperName || '').trim());
  const shown = hs.slice(0, 3).map((h) => ({ who: String(h.helperName).trim(), what: String(h.label || '').trim().toLowerCase() }));
  const b = borrowed || {};
  const line = (hs.length ? 'Your helpers know their part.' : 'Everything is covered.') + (b.total ? (b.stillToGo ? ' Still to go back after: ' + b.stillToGo + '.' : ' Everything borrowed is back.') : '');
  return { title: 'That’s the space.', line, bringers: { shown, more: Math.max(0, hs.length - shown.length) }, next: nextOf(lead) };
}

/** Seating's done card (canvas HO5): everyone who has not said no has a seat; each
 *  table by its label and the first names at it. `forNow`: a reply is still open,
 *  so it never says everyone (#85, owner 12/28/2026). */
export function seatingDoneCopy({ tables, seated, forNow = false, lead }) {
  const ts = (tables || []).filter((t) => t && (t.guests || []).length);
  // Names as she entered them ("Aunt Dee" stays whole).
  const first = (g) => String((g && g.name) || '').trim();
  const shown = ts.slice(0, 3).map((t) => {
    const names = t.guests.map(first).filter(Boolean);
    const what = names.length > 3 ? names.slice(0, 2).join(', ') + ' and ' + (names.length - 2) + ' more' : names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || '';
    return { who: String(t.label || 'Table').trim(), what };
  });
  const n = Number(seated) || 0;
  const line = (ts.length === 1 ? 'One table' : ts.length + ' tables') + ', ' + n + (n === 1 ? ' person' : ' people') + (forNow ? '.' : ', everyone seated.');
  return { title: forNow ? 'Seats set for now.' : 'Everyone has a seat.', line, bringers: { shown, more: Math.max(0, ts.length - shown.length), moreWord: 'more tables' }, next: nextOf(lead) };
}

/** Guests' done card (canvas HO2, "Guests are locked · hands over"): shown only
 *  once she locked the count (guestPathState().locked). Names come from the
 *  list's own replies; "coming" is the RSVP's own word. Nothing about a late
 *  reply is promised: the page's lock sheet says what reopening does. */
export function guestsDoneCopy({ ev, locked, lead }) {
  const n = Number(locked) || 0;
  const yes = (Array.isArray(ev && ev.guests) ? ev.guests : []).filter((g) => g && rsvpState(g) === 'yes' && String(g.name || '').trim());
  const shown = yes.slice(0, 2).map((g) => ({ who: String(g.name).trim().split(/\s+/)[0], what: 'coming' }));
  const line = n ? 'Locked at ' + n + '. Food and seats plan for ' + n + ' now.' : 'The count is locked.';
  return { title: 'That’s the count.', line, bringers: { shown, more: Math.max(0, yes.length - shown.length), moreWord: 'more said yes' }, next: nextOf(lead) };
}

/** Date & time's done card (owner 12/10, "after done, where does host go?"):
 *  the day and the time she set, in words, and the engine's next step. */
export function dateDoneCopy({ dateWords, timeWords, lead }) {
  const when = [dateWords, timeWords].filter(Boolean).join(' · ');
  return { title: 'The date is set.', line: (when ? when + '. ' : '') + 'Every countdown and deadline now counts back from it.', bringers: { shown: [], more: 0 }, next: nextOf(lead) };
}

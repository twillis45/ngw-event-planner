// ─── WHAT A "DONE" RESTS ON — the basis sidecar for every status write ───────
//
// PLAN P0-2 (claim basis on every status write), slice S0. A tile that says
// "done" today cannot say whether the HOST SAID SO (a tap on "Mark paid") or
// the app SAW IT (a delivered email, a receipt price, a vendor's reply). The
// value is stored; the basis is not. This module names the vocabulary and the
// ONE write builder, in the shape `settleChoicePatch` (choiceProvenance.js)
// already proved for decisions: a SIDECAR map beside the value, written in the
// same patch, so the two cannot drift. "Unknown" is its own answer: a value
// with no recorded basis is read through `legacyBasis`, which never guesses up.
//
// NOTHING READS THIS YET (S0). No tile, label, count or copy changes, and no
// existing writer is rewritten; the scan in hostv2/scripts/singleSourceCensus.mjs
// (claimBasisProof) counts today's direct writers as the grandfather list that
// S1-S9 retire one family at a time.
//
// A LEAF ON PURPOSE: no imports. The census script loads this file under plain
// node, and the host bundle must not pick up anything with it. (claimBasis.js,
// the research-claim grader, imports the whole research policy corpus and has
// no hostv2 consumer, so it is NOT re-exported from here.)
//
// PURE: no I/O, no storage. `settleClaim` reads the clock only when the caller
// gave no `at`.

/** The fact name of one send's ledger entry. */
export const sendFact = (key) => `sendLedger:${key}`;
/** The send family has no builder of its own: this wraps a ledger builder's output (lib/sendLedger) as settleClaim's valuePatch. */
export const sendValuePatch = (ledger) => ({ sendLedger: ledger });

/** What a status claim rests on. */
export const STATUS_BASIS = Object.freeze(['act', 'evidence', 'host_claim', 'inferred']);
// act        the app did it and holds the record
// evidence   the app was shown proof (a system-verified state)
// host_claim the host's own word ("I paid it", "I told them", a price she typed)
// inferred   the app is guessing from something else. Never green by itself.

/** Where the sidecar map lives on the event, mirroring CHOICE_SOURCE_FIELD. */
export const STATUS_BASIS_FIELD = 'statusBasis';

/** Only act and evidence may turn a tile green. */
export const countsGreen = (b) => b === 'act' || b === 'evidence';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const mapOf = (ev, field) => (ev && isObj(ev[field]) ? ev[field] : {});
const rowsOf = (ev, field) => (ev && Array.isArray(ev[field]) ? ev[field] : []);
const present = (v) => v !== undefined && v !== null && v !== false && v !== '';

const ALL = STATUS_BASIS;
const HOST_ONLY = Object.freeze(['host_claim']);

// The server-email states that mean a mail service took the message (sendLedger.recordEmailSend). NOT that anyone got
// it, so inferred at most. Every other state of a system send ('sending', 'failed', 'bounced', unknown) claims nothing.
const SERVER_TOOK = Object.freeze(['accepted', 'delivered']);
const systemSend = (e) => !!e && e.attested === false;

// A builder for the common shape: an event-level map keyed by item id.
const byId = (field) => ({
  read: (ev, id) => mapOf(ev, field)[id],
  patch: (ev, id, v) => ({ [field]: { ...mapOf(ev, field), [id]: v } }),
});
// A builder for a field on one row of an event-level array (vendors, timeline).
const onRow = (arr, field) => ({
  read: (ev, id) => { const r = rowsOf(ev, arr).find((x) => x && String(x.id) === id); return r ? r[field] : undefined; },
  patch: (ev, id, v) => {
    if (!rowsOf(ev, arr).some((x) => x && String(x.id) === id)) throw new Error(`settleClaim: no ${arr} row "${id}"`);
    return { [arr]: rowsOf(ev, arr).map((x) => (x && String(x.id) === id ? { ...x, [field]: v } : x)) };
  },
});
// One scalar on the event itself (id is always "event").
const scalar = (field) => ({ read: (ev) => (ev ? ev[field] : undefined) });

/**
 * THE REGISTRY. Every status family: the stored field(s), the bases it may
 * legally carry, and the read-time rule for values written before this existed.
 *
 *   fields   the stored (leaf) fields a write to this family touches. `top` is the
 *            top-level event keys a patch for it may carry (defaults to fields). `writes` are the
 *            source patterns the claimBasisProof scan counts (default: each
 *            field written as an object key or assigned to).
 *   read     the current stored value for an id (undefined = nothing to claim)
 *   patch    builds the value patch. ABSENT means the family's value shape is
 *            owned by an existing builder (settleChoicePatch, recordHandoff,
 *            recordTold, rideFieldsFor...) and the caller passes its output as
 *            `opts.valuePatch`, which settleClaim checks only touches `fields`.
 *   legacy   (event, id) -> a basis another recorded fact shows (today only
 *            'inferred' or 'host_claim'), or null for the host's word.
 *   rule     the legacy rule in words, for the handoff and the tests.
 *
 * Every field below was confirmed against current code on 12/16/2026.
 * Deliberately NOT registered, no confirmed writer: vendor reconfirm
 * (`reconfirmedAt` is only listed in duplicateEvent.js, nothing writes it) and
 * "typed place facts" (no single status field; S-slice to scope).
 */
export const STATUS_FACTS = Object.freeze({
  risk:          { fields: ['riskStatus'], bases: ALL, ...byId('riskStatus'), rule: 'a covered risk is the host\'s word' },
  shopGot:       { fields: ['foodGot'], bases: ALL, ...byId('foodGot'), rule: 'a bought tick is the host\'s word' },
  shopSkip:      { fields: ['foodSkip'], bases: ALL, ...byId('foodSkip'), rule: 'a skipped item is the host\'s word' },
  // Price + "this price is real" are one unit (mergePlan PAIR). The value shape
  // belongs to mergePlan/priceLine, so the caller supplies the patch.
  // A typed amount (lib/shoppingSpent paidEdit) is built here; null takes the amount out. Other writers (estimates, receipt
  // shares) still pass their own patch.
  shopLocked:    {
    fields: ['foodLocked', 'foodReal', 'foodPaidFrom'], bases: ALL,
    read: (ev, id) => mapOf(ev, 'foodLocked')[id],
    patch: (ev, id, v) => {
      const locked = { ...mapOf(ev, 'foodLocked') }; const real = { ...mapOf(ev, 'foodReal') }; const from = { ...mapOf(ev, 'foodPaidFrom') };
      delete from[id]; // hers now, not a receipt share
      if (v == null) { delete locked[id]; delete real[id]; } else { locked[id] = v; real[id] = true; }
      return { foodLocked: locked, foodReal: real, foodPaidFrom: from };
    },
    rule: 'a locked price is the host\'s word, typed as the real one (foodReal, receipt split) or an estimate: the app reads no receipt',
  },
  checklist:     { fields: ['done'], top: ['timeline'], writes: ['{own}\\{\\s*\\.\\.\\.[\\w.]+\\s*,\\s*done\\s*:', '\\btask\\s*:[^{}]*\\bdone\\s*:', '\\.done\\s*=(?!=)'], bases: ALL, ...onRow('timeline', 'done'), rule: 'a ticked step is the host\'s word' },
  // settleChoicePatch owns the value, the choiceSource map and indoorOutdoor.
  // choiceSource (choiceProvenance) says who settled it: 'host' chose, 'accepted' took the app's suggestion. A suggestion the host took is not
  // the host's own evidence, so it reads inferred (confirm), never green. No source recorded is the host's word.
  decision:      {
    fields: ['foodChoices', 'choiceSource', 'indoorOutdoor'], bases: ALL, read: (ev, id) => mapOf(ev, 'foodChoices')[id],
    legacy: (ev, id) => { const src = mapOf(ev, 'choiceSource')[id]; return src === 'accepted' ? 'inferred' : src === 'host' ? 'host_claim' : null; },
    rule: 'choiceSource host is the host\'s word; accepted (an app suggestion taken) is inferred; none recorded is the host\'s word',
  },
  helperConfirmed: { fields: ['helperConfirmed'], bases: ALL, ...byId('helperConfirmed'), rule: 'the host marking a helper confirmed is the host\'s word' },
  guestTold:     { fields: ['guestTold'], bases: HOST_ONLY, read: (ev, id) => mapOf(ev, 'guestTold')[id], rule: 'a told record is attested:true, the host\'s word, never a delivery claim' },
  vendorStatus:  { fields: ['status'], top: ['vendors'], writes: ['{own}status\\s*:\\s*[\'"](?:Considering|Quoted|Contracted|Deposit Paid|Confirmed|Booked)[\'"]'], bases: ALL, ...onRow('vendors', 'status'), rule: 'a vendor status the host picked is the host\'s word' },
  vendorDeposit: { fields: ['depositPaid'], top: ['vendors'], bases: ALL, ...onRow('vendors', 'depositPaid'), rule: 'deposit paid is the host\'s word' },
  vendorBalance: { fields: ['balancePaid'], top: ['vendors'], bases: ALL, ...onRow('vendors', 'balancePaid'), rule: 'balance paid is the host\'s word' },
  vendorCoi:     { fields: ['coiStatus', 'coiVerified'], top: ['vendors'], bases: ALL, ...onRow('vendors', 'coiStatus'), rule: 'a COI state the host set is the host\'s word' },
  vendorDiy:     { fields: ['vendorDiy'], bases: HOST_ONLY, ...byId('vendorDiy'), rule: 'doing it herself is only ever the host\'s word' },
  // The guests array shape is owned by HostShellV2's travel writers; caller supplies the patch.
  lodging:       {
    fields: ['travel.lodging.status'], top: ['guests'], writes: ['\\bnextLodgingStatus\\s*\\('], bases: ALL,
    read: (ev, id) => { const g = rowsOf(ev, 'guests').find((x) => x && String(x.id) === id); return g && g.travel && g.travel.lodging ? g.travel.lodging.status : undefined; },
    rule: 'a guest lodging status the host cycled is the host\'s word',
  },
  ride:          {
    fields: ['travel.ground'], top: ['guests'], writes: ['\\brideFieldsFor\\s*\\('], bases: ALL,
    read: (ev, id) => { const g = rowsOf(ev, 'guests').find((x) => x && String(x.id) === id); return g && g.travel && g.travel.ground ? g.travel.ground : undefined; },
    rule: 'a ride answer the host cycled is the host\'s word',
  },
  invite:        {
    fields: ['invitesSentAt', 'invitesSentVia', 'invitesSentMessage'], bases: ALL, ...scalar('invitesSentAt'),
    // NEVER evidence: "delivered" means the server took the message, not that a guest got it (NYE-25 #353, #356, #358). Inferred at most.
    legacy: (ev) => (ev && ev.invitesSentVia === 'delivered' ? 'inferred' : null),
    rule: 'invitesSentVia "delivered" (the server took it, not the guest got it) is inferred, never green; "link" and "marked" are the host\'s word',
  },
  sendLedger:    {
    fields: ['sendLedger'], bases: ALL,
    read: (ev, id) => { const e = mapOf(ev, 'sendLedger')[id]; return systemSend(e) && !SERVER_TOOK.includes(e.status) ? undefined : e; },
    legacy: (ev, id) => (systemSend(mapOf(ev, 'sendLedger')[id]) ? 'inferred' : null),
    rule: 'a server send (attested:false) that was accepted or delivered is inferred, never green; sending, failed or bounced claims nothing; attested:true is a host handoff',
  },
  rosDone:       { fields: ['rosDone'], bases: ALL, ...byId('rosDone'), rule: 'a schedule tick is the host\'s word' },
  dietaryNoted:  { fields: ['dietaryNoted', 'dietaryNotedTags'], bases: ALL, ...scalar('dietaryNoted'), rule: 'the host noting the diets is the host\'s word (a plan stored before 12/22/2026 with it set settles the diets only)' },
  allergiesNoted: { fields: ['allergiesNoted'], bases: ALL, ...scalar('allergiesNoted'), rule: 'the host noting the allergies ("Nobody has an allergy") is the host\'s word; noting the diets never is it' },
});

/** Source patterns the claimBasisProof scan counts for one family (strings; the scan builds the RegExp). `{own}` marks "not a longer
 *  name or a property read": the scan (Node) puts that lookbehind in, so none ships (Safari below 16.4). */
export const writeScanSources = (fam) => {
  const f = STATUS_FACTS[fam];
  if (!f) return [];
  if (f.writes) return f.writes;
  return f.fields.map((x) => `{own}${x}\\s*:|\\.${x}\\s*=(?!=)`);
};

/** 'vendorDeposit:v1' -> { family, id }. A bare scalar family ('invite') means id 'event'. */
export function parseFact(fact) {
  const s = String(fact == null ? '' : fact);
  const i = s.indexOf(':');
  const family = i < 0 ? s : s.slice(0, i);
  const def = STATUS_FACTS[family];
  if (!def) throw new Error(`settleClaim: "${s}" is not a registered status fact`);
  const id = i < 0 ? 'event' : s.slice(i + 1);
  if (!id) throw new Error(`settleClaim: "${s}" names no id`);
  return { family, id, def, key: `${family}:${id}` };
}

const hasWitness = (w) => (typeof w === 'string' && w.trim() !== '') || (isObj(w) && (present(w.ref) || present(w.id)));

/**
 * THE ONE WRITE BUILDER. Returns the patch for the stored value AND the basis
 * beside it, so a status can never be stored without saying what it rests on.
 *
 *   event    the current event (read for the sidecar map to merge into)
 *   fact     'family:id' from STATUS_FACTS ('invite' alone for event scalars)
 *   value    the new stored value
 *   basis    one of STATUS_BASIS
 *   witness  REQUIRED for act and evidence: what proves it ('delivered:<msg id>',
 *            'receipt:<id>', { kind, ref }). A claim without a witness is a host claim.
 *   opts     { at, valuePatch } - `at` pins the timestamp; `valuePatch` carries the
 *            output of the family's existing builder, checked to touch only its fields.
 *
 * Throws on an unregistered fact, a basis outside STATUS_BASIS (or not legal for
 * the family), act/evidence with no witness, or a value patch that strays.
 */
export function settleClaim(event, fact, value, basis, witness, opts) {
  const { family, id, def, key } = parseFact(fact);
  if (!STATUS_BASIS.includes(basis)) throw new Error(`settleClaim: basis "${basis}" is not one of ${STATUS_BASIS.join(', ')}`);
  if (!def.bases.includes(basis)) throw new Error(`settleClaim: ${family} cannot rest on "${basis}" (legal: ${def.bases.join(', ')})`);
  if (countsGreen(basis) && !hasWitness(witness)) throw new Error(`settleClaim: "${basis}" needs a witness reference`);
  const o = opts || {};
  let valuePatch;
  if (o.valuePatch !== undefined) {
    if (!isObj(o.valuePatch)) throw new Error('settleClaim: valuePatch must be an object');
    const allowed = def.top || def.fields;
    const stray = Object.keys(o.valuePatch).filter((k) => !allowed.includes(k));
    if (stray.length) throw new Error(`settleClaim: ${family} may not write ${stray.join(', ')}`);
    valuePatch = o.valuePatch;
  } else if (def.patch) {
    valuePatch = def.patch(event, id, value);
  } else {
    throw new Error(`settleClaim: ${family} has no value builder; pass its builder's output as opts.valuePatch`);
  }
  const entry = { basis, at: o.at || new Date().toISOString(), ...(countsGreen(basis) ? { witness } : {}) };
  return { ...valuePatch, [STATUS_BASIS_FIELD]: { ...mapOf(event, STATUS_BASIS_FIELD), [key]: entry } };
}

/**
 * What a value written BEFORE the sidecar existed can honestly be said to rest
 * on. Pure, read-time, and never green: inferred where another recorded fact says
 * the app only suggested it or a server only took it (an accepted decision, an
 * accepted send); otherwise host_claim; null when there is no claim to grade
 * (nothing recorded, or a send that did not go out). NEVER upgraded by a guess.
 */
export function legacyBasis(fact, event) {
  const { def, id } = parseFact(fact);
  const v = def.read ? def.read(event, id) : undefined;
  if (!present(v)) return null;
  const proved = def.legacy ? def.legacy(event, id) : null;
  return STATUS_BASIS.includes(proved) ? proved : 'host_claim';
}

/** The basis a reader should use: the recorded sidecar entry if there is one, else the legacy rule. */
export function basisFor(fact, event) {
  const { key } = parseFact(fact);
  const e = mapOf(event, STATUS_BASIS_FIELD)[key];
  return e && STATUS_BASIS.includes(e.basis) ? e.basis : legacyBasis(fact, event);
}

/**
 * Roll a set of claims up to one word. claims: [{ done: boolean, basis }].
 *   done     every claim done, every basis counts green
 *   said     every claim done, at least one only the host's word
 *   confirm  a done claim rests on an inference: the host should confirm it
 *   open     anything else (including no claims at all)
 * A claim that is not done contributes nothing but its openness; its basis is moot.
 */
export function greenFrom(claims) {
  const list = Array.isArray(claims) ? claims.filter(Boolean) : [];
  if (!list.length) return 'open';
  if (list.some((c) => c.done && c.basis === 'inferred')) return 'confirm';
  if (!list.every((c) => c.done)) return 'open';
  return list.every((c) => countsGreen(c.basis)) ? 'done' : 'said';
}

// P8b (12/28/2026). A guest row is one reply and can be five people, so a number of ROWS is not a
// headcount. Text searches missed twins three rounds running, so this reads the syntax tree: every
// `.length` of a guest list (or of anything filtered from one) that is used as a number must be listed
// below. People come from rosterPeople / guestTally(event).coming / guestCountFor(event).count.
// WHAT IT DOES NOT SEE: a list under a name that says nothing about guests and was not assigned from one,
// a count made by a loop or reduce rather than .length (plus-ones without kids has its own check), a new
// count whose surrounding expression reads exactly like a listed one, and the frozen src/App.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory()
  ? (f.name === '__tests__' || f.name === 'node_modules' ? [] : files(path.join(d, f.name)))
  : (/\.(js|jsx|mjs)$/.test(f.name) && !/\.test\./.test(f.name) ? [path.join(d, f.name)] : [])));

const NAME = /^(guests|roster|allGuests|guestList|invitees)$|Guests$|Roster$/;
const traverse = _traverse.default || _traverse;

/** Every place a guest list's length is used as a number, as the text of the expression around it. */
export function rowCounts(code) {
  const ast = parse(code, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  // A name is a guest list if it says so, or if it was assigned from one in a scope that reaches here.
  const isList = (n, scope, seen = new Set()) => {
    if (!n) return false;
    if (n.type === 'Identifier') {
      if (NAME.test(n.name)) return true;
      const b = scope.getBinding(n.name);
      if (!b || seen.has(b) || b.path.node.type !== 'VariableDeclarator' || b.path.node.id.type !== 'Identifier') return false;
      seen.add(b);
      return isList(b.path.node.init, b.path.scope, seen);
    }
    if (/^(Optional)?MemberExpression$/.test(n.type)) return !n.computed && NAME.test(n.property.name);
    if (n.type === 'LogicalExpression') return isList(n.left, scope, seen) || isList(n.right, scope, seen);
    if (n.type === 'ConditionalExpression') return isList(n.consequent, scope, seen) || isList(n.alternate, scope, seen);
    if (n.type === 'ArrayExpression') return n.elements.some((e) => e && e.type === 'SpreadElement' && isList(e.argument, scope, seen));
    if (/^(Optional)?CallExpression$/.test(n.type)) {
      const c = n.callee;
      if (c.type === 'Identifier') return /^(arr|asArray)$/.test(c.name) && isList(n.arguments[0], scope, seen);
      return /MemberExpression$/.test(c.type) && /^(filter|slice|sort|concat|reverse)$/.test(c.property.name) && isList(c.object, scope, seen);
    }
    return false;
  };
  const text = (n) => code.slice(n.start, n.end).replace(/\s+/g, ' ');
  const sites = [];
  const look = (path) => {
    const n = path.node; const p = path.parent;
    if (n.computed || n.property.name !== 'length' || !isList(n.object, path.scope)) return;
    // asking only whether there are any, or walking the list by index, is not a count
    const notACount = (p.type === 'BinaryExpression' && /^([<>]=?|[=!]==?)$/.test(p.operator) && p.right.type === 'NumericLiteral' && p.right.value <= 1)
      || (p.type === 'UnaryExpression' && p.operator === '!')
      || ((p.type === 'ConditionalExpression' || p.type === 'IfStatement') && p.test === n)
      || (p.type === 'LogicalExpression' && p.operator === '&&' && p.left === n)
      || (path.parentPath.parentPath?.node.type === 'ForStatement' && path.parentPath.parentPath.node.test === p);
    if (notACount) return;
    let at = path.parentPath;
    while (at.node.end - at.node.start < 30 && at.parentPath && at.parentPath.node.end - at.parentPath.node.start <= 160) at = at.parentPath;
    sites.push(text(at.node));
  };
  traverse(ast, { MemberExpression: look, OptionalMemberExpression: look });
  return sites;
}

// Counts that are RIGHT AS ROWS: of names, replies or invitations. Each place is listed by the text of the
// expression around it, so a new count fails even when another in the same file goes away.
const ROWS = {
  "src/CommandCenter.jsx": ["confirmed of invited", [
    "yesGuests = guests.filter(g => g.rsvp === 'Yes').length",
    "yesGuests / guests.length >= 0.7",
    "`${yesGuests} confirmed of ${guests.length} invited`",
  ]],
  "src/components/ImportWizard.jsx": ["rows of the list being replaced", [
    "<strong>{existingGuests.length}</strong>",
    "{existingGuests.length}",
  ]],
  "src/guestsKit/GuestsPage.jsx": ["names on the list", [
    "const named = guests.length;",
    "layout === 'split' && guests.length",
    "Math.min(shown.length - 1, Math.max(0, cur + (e.key === 'ArrowDown' ? 1 : -1)))",
    "<p className=\"hh\" data-household={x.group || 'none'}>{x.group || 'Everyone else'} · {x.guests.length}</p>",
  ]],
  "src/lib/afterPart.js": ["rows: thank-yous, one per reply", [
    "yes: yesGuests.length",
    "thanked: yesGuests.filter((g) => g.thankYouSent === true).length",
  ]],
  "src/lib/assembleRevealEngines.js": ["rows: names recorded", [
    "rosterCount: (event.guests || []).filter(g => g && String(g.name || '').trim()).length",
  ]],
  "src/lib/crabPlan.js": ["rows: who ticked crabs (the toggle is per row)", [
    "pickersYes = attending.filter(g => g.picksCrabs === true).length",
    "pickersNo = attending.filter(g => g.picksCrabs === false).length",
    "attending.length - pickersYes - pickersNo",
  ]],
  "src/lib/datePoll.js": ["rows: who answered the date poll", [
    "answered = guests.filter((g) => picked(g).some((id) => options.some((o) => o.id === id))).length",
    "{ rows, answered, asked: guests.length }",
  ]],
  "src/lib/dayAlerts.js": ["rows: replies still out, and allergy entries", [
    "pendingRsvp = (event.guests || []).filter(g => g && g.name && (!g.rsvp || g.rsvp === 'Pending' || g.rsvp === 'Maybe')).length",
    "`${allergyGuests.length} guest${allergyGuests.length > 1 ? 's' : ''} with allergies`",
  ]],
  "src/lib/decisionConfidence.js": ["rows with no table", [
    "unseated = conf.filter((g) => !g.table).length",
  ]],
  "src/lib/disclosure.js": ["only asked whether there are any", [
    "arr(e && e.guests).length || Number(e && e.guestCount)",
  ]],
  "src/lib/eventSolve.mjs": ["rows: share of replies in", [
    "rsvped.length / guests.length >= 0.8",
    "rsvped.length / guests.length >= 0.8",
  ]],
  "src/lib/giftLog.js": ["rows: gift givers", [
    "{ total: from.reduce((t, g) => t + cashOf(g), 0), from: from.length }",
  ]],
  "src/lib/guestBulk.js": ["rows picked or removed", [
    "hit = all.filter((g) => g && on.has(g.id)).length",
    "const n = all.length - gs.length;",
    "const n = all.length - gs.length;",
  ]],
  "src/lib/guestEdits.js": ["rows: names added", [
    "' — ' + (existing.length + add.length)",
  ]],
  "src/lib/guestMerge.js": ["row indexes in the merge", [
    "for (let ix = start.length; ix < guests.length; ix++) changed.add(ix);",
  ]],
  "src/lib/guestPath.js": ["rows: names and invitations", [
    "reached = (Array.isArray(e.guests) ? e.guests : []).filter((g) => g && g.invitedAt).length",
    "const named = guests.length;",
    "replied: guests.filter((g) => hadIt(g) && answered(g)).length",
    "invited: guests.filter(hadIt).length",
  ]],
  "src/lib/guestRows.js": ["rows the invite can reach", [
    "count = guests.filter((g) => reach(g) && !wasInvited(event, g)).length",
  ]],
  "src/lib/guestTally.js": ["the reader’s own row totals", [
    "{ coming, maybe, notReplied, cantMakeIt, yesRows, maybeRows, rows: list.length }",
  ]],
  "src/lib/guestTold.js": ["rows told a change", [
    "const total = reachable.length;",
    "told = reachable.filter((g) => isTold(map, g.id)).length",
  ]],
  "src/lib/helperResponsibility.js": ["name matches", [
    "if (same.length >= 2) return { guestId: null, name: typed };",
  ]],
  "src/lib/lodgingIntel.js": ["votes, needs, couples and the lodging roster", [
    "` — ${voted} of ${roster.length || voted} have said`",
    "inPairRows = roster.filter((g) => g && String(g.coupleId || '').trim()).length",
    "plusOnes = roster.filter((g) => g && !String(g.coupleId || '').trim() && String(g.plusOne || '').trim()).length",
    "needsAccess = roster.filter((g) => g && /wheelchair|step-free|stairs|mobility|walker|cane/i.test(String(g.needs || ''))).length",
    "lg && Array.isArray(lg.roster) ? lg.roster.length : 0",
  ]],
  "src/lib/phaseProgress.js": ["rows: thank-yous", [
    "thanked = confirmed.filter(g => g.thankYouSent === true).length",
    "handled: thanked >= confirmed.length",
    "`Send thank-yous · ${confirmed.length - thanked} left`",
  ]],
  "src/lib/planCalendar.js": ["rows: replies out", [
    "listHost && deadline && guests.length",
    "`${waiting.length} of ${guests.length} still out`",
    "`${waiting.length} of ${guests.length} still out`",
    "listHost && deadline && sentDay && waiting.length",
    "`Send: nudge the ${waiting.length} who haven’t replied`",
    "repliesSince = (Array.isArray(ev.guests) ? ev.guests : []) .filter((g) => g && Number.isFinite(Date.parse(g.repliedAt)) && Date.parse(g.repliedAt) >= since).length",
  ]],
  "src/lib/playbooks/index.js": ["replies pending and invited", [
    "pending = list.filter((g) => !rsvpIsSettled(g)).length",
    "invited: list.length",
  ]],
  "src/lib/positiveAttention.js": ["rows: confirmed of invited", [
    "yes = guests.filter((g) => g && g.rsvp === 'Yes').length",
    "guests.length > 0 && yes / guests.length >= 0.7",
    "`${yes} of ${guests.length} confirmed`",
  ]],
  "src/lib/seatingPlan.js": ["rows placed at a table by the spread", [
    "{ guests: all.map(g => (g && updates[g.id] ? { ...g, table: updates[g.id] } : g)), placed: open.length, heads: load }",
  ]],
  "src/lib/sectionDirectory.js": ["flight roster rows", [
    "unset = (travel.air.roster || []).filter(r => r && !r.arriveDate).length",
  ]],
  "src/lib/surfaceRegistry.js": ["rows: invitations answered", [
    "const n = silent.length;",
    "`Your reply-by date passed ${late === 1 ? 'yesterday' : `${late} days ago`} · ${guests.length - n} of ${guests.length} have answered`",
    "`Your reply-by date passed ${late === 1 ? 'yesterday' : `${late} days ago`} · ${guests.length - n} of ${guests.length} have answered`",
    "total = (lg.roster || []).length",
  ]],
  "src/lib/travelPlan.js": ["lodging and ride roster rows", [
    "rosterMode ? lodgingRoster.filter((r) => r.status === 'not_started').length : null",
    "needRide.length - offeredSeats",
  ]],
  "src/lib/whoIsConfirmed.js": ["rows: invited, yes, maybe, no", [
    "invited: roster.length",
    "yes: roster.filter((g) => said(g, 'yes')).length",
    "maybe: roster.filter((g) => said(g, 'maybe')).length",
    "no: roster.filter((g) => said(g, 'no')).length",
  ]],
  "src/plan/ClientIntakeFlow.jsx": ["rows just typed at intake, one name each", [
    "data.guestEstimate || data.guests?.length",
    "data.guestEstimate || (data.guests || []).length",
    "data.guestEstimate || (data.guests || []).length",
  ]],
  "hostv2/src/HostShellV2.jsx": ["replies, invitations, and lodging and flight rows", [
    "'Group rate ends — ' + travel.lodging.notBookedCount + ' of ' + travel.lodging.roster.length",
    "yesN = (event.guests || []).filter(g => g && g.rsvp === 'Yes').length",
    "invitedN = (event.guests || []).length",
    "{(event.guests || []).filter(g => g && g.rsvp === 'Yes').length}",
    "<>{(event.guests || []).filter(g => g && g.rsvp === 'Yes').length} confirmed · {(event.guests || []).length} invited</>",
    "travel.lodging.notBookedCount + ' of ' + travel.lodging.roster.length",
    "have = arr.roster.filter(r => r.hasFlightInfo).length",
    "have + ' of ' + arr.roster.length",
    "lg.roster.length - (lg.notBookedCount || 0)",
    "`${lg.roster.length - (lg.notBookedCount || 0)} of ${lg.roster.length} have a room`",
    "haveCount = ar.roster.filter(r => r.hasFlightInfo).length",
    "`${haveCount} of ${ar.roster.length}`",
    "haveCount >= ar.roster.length ? 'ok' : undefined",
    "haveCount < ar.roster.length ? 'Tap a name to add more as you hear.' : 'The whole board is filled in.'",
    "t.guests.length > 4 ? ' +' + (t.guests.length - 4) : ''",
    "t.guests.length > 4 ? ' +' + (t.guests.length - 4) : ''",
    "(event.guests || []).length >= 8",
    "(event.guests || []).length >= 8",
    "replied = invited.filter((g) => rsvpHasResponded(g)).length",
    "out && invited.length",
    "waiting = invited.length - replied",
    "{ invited: invited.length, replied, waiting }",
    "_outstanding = (event.guests || []).filter((g) => g && !String(g.rsvp || '').trim()).length",
    "(v) => all.filter((g) => String((g && g.rsvp) || '') === v).length",
    "!peopleMode && heads !== yes.length",
    "(heads !== yes.length) || (rsvpBy && rsvpBy.iso && !isPast)",
    "(event.guests || []).length >= 8",
    "(v) => all.filter((g) => String(g && g.rsvp || '') === v).length",
    "invited={(event.guests || []).length}",
  ]],
  "hostv2/src/InviteV2.jsx": ["“N have said yes” is a count of replies", [
    "event.rosterUnknown ? (Number.isFinite(Number(event.goingCount)) ? Number(event.goingCount) : null) : (event.guests || []).filter(g => g && g.rsvp === 'Yes').length",
  ]],
  "hostv2/src/LodgingCockpit.jsx": ["rows of the lodging roster", [
    "`${left} of ${roster.length} still need a room${String(stayDeadline(event)).trim() ? ' before the rate ends' : ''}.`",
  ]],
  "hostv2/src/NeuDatePage.jsx": ["rows: who voted", [
    "who.length > 4 ? <span className=\"neu-dt-av\">+{who.length - 4}</span> : null",
    "<span className=\"neu-dt-av\">+{who.length - 4}</span>",
  ]],
  "hostv2/src/NeuGuests.jsx": ["tokens already drawn, one per row", [
    "Math.min(guests.length, SEATS_SHOWN)",
  ]],
  "hostv2/src/NeuInviteStep.jsx": ["who the invite goes to (“the N on your list”)", [
    "return (Array.isArray(ev && ev.guests) ? ev.guests : []).filter((g) => g && g.rsvp !== 'No').length;",
  ]],
  "hostv2/src/partDone.js": ["rows: tables, and names said yes", [
    "(t) => t && (t.guests || []).length",
    "Math.max(0, yes.length - shown.length)",
  ]],
};

// KNOWN FAULTS: rows, or people left out, that are not fixed. PROPOSED, and waiting on the owner's yes
// (rule 8). Each fails once its date passes; remove it in the change that fixes it.
const KNOWN_FAULTS = [
  { id: 'ENG-F1', owner: 'Todd', expires: '2027-01-15', check: 'sum', file: 'src/lib/seatingPlan.js',
    site: 'return 1 + plusOneCount(g);',
    cause: 'Chairs leave out a row’s kids. seatingPlan.test pins the legacy rollup (count 4 beside 3 kids), so seating them is a ruling.' },
  { id: 'ENG-F2', owner: 'Todd', expires: '2027-01-15', check: 'count', file: 'src/lib/lodgingIntel.js',
    site: "roster.length - inPairRows - plusOnes",
    cause: 'A row that declined still gets a room. The owner’s 12/28 ruling that a “no” frees its seat does not speak to rooms.' },
  { id: 'ENG-F3', owner: 'Todd', expires: '2027-01-15', check: 'count', file: 'hostv2/src/InviteV2.jsx',
    site: "event.rosterUnknown ? (Number.isFinite(Number(event.goingCount)) ? Number(event.goingCount) : null) : (event.guests || []).filter(g => g && g.rsvp === 'Yes').length",
    cause: 'The recap’s “N of us were there” counts yes replies; the server’s goingCount does too, so both move together.' },
];

// src/App.js is the frozen legacy shell (A1 freeze): only security and data-loss fixes go there, so it is not read.
const files_ = () => ['src', 'hostv2/src'].flatMap((d) => files(path.join(root, d))).filter((f) => path.relative(root, f) !== path.join('src', 'App.js'));
const scan = () => files_().map((f) => [path.relative(root, f), rowCounts(fs.readFileSync(f, 'utf8'))]);

describe('no reader counts guest rows as people', () => {
  // Every shape that has shipped a wrong number, each of which the check must see.
  it.each([
    ['fallback', 'const n = guestCountFor(event).count || guests.length;'],
    ['estimate fallback', 'const n = Number(e.guestEstimate) || (Array.isArray(e.guests) ? e.guests.length : 0);'],
    ['yes rows', "const coming = guests.filter((g) => g && g.rsvp === 'Yes').length;"],
    ['yes rows, two lines', "const yes = (event.guests || []).filter(g => g.rsvp === 'Yes'); const n = `plan for ${yes.length}`;"],
    ['not-declined rows', "const n = (event.guests || []).filter((g) => g.rsvp !== 'No').length;"],
    ['a copy of the list', 'const list = Array.isArray(ev.guests) ? ev.guests : []; return list.length;'],
    ['open seats', 'const open = Math.max(0, planned - guests.length);'],
    ['a note', "const line = (event.guests || []).length + ' people';"],
  ])('sees %s', (_, code) => expect(rowCounts(code).length).toBeGreaterThan(0));

  it('does not count asking whether there are any, or walking by index', () => {
    expect(rowCounts('if (guests.length > 0 && !(event.guests || []).length) x(); const a = guests.length ? 1 : 2; for (let i = 0; i < guests.length; i++) y();')).toEqual([]);
  });

  it('tells one count from another, so a swap in one file fails', () => {
    const rows = "const out = guests.filter((g) => !g.rsvp).length;";
    const people = "const yes = guests.filter((g) => g.rsvp === 'Yes').length;";
    expect(rowCounts(rows)).not.toEqual(rowCounts(people));
  });

  it('every guest-list count is one that was looked at', () => {
    const found = Object.fromEntries(scan().filter(([, l]) => l.length).map(([f, l]) => [f, [...l].sort()]));
    const listed = Object.fromEntries(Object.entries(ROWS).map(([f, [, l]]) => [f, [...l]]));
    for (const k of KNOWN_FAULTS.filter((x) => x.check === 'count')) (listed[k.file] ||= []).push(k.site);
    for (const l of Object.values(listed)) l.sort();
    expect(found).toEqual(listed);
  }, 120000);

  // A reply is the guest, her plus-ones AND her kids: a sum of 1 + plusOneCount that drops the kids is short.
  it('no new sum of people leaves the kids out', () => {
    const short = files_().flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
      .filter((l) => /1 \+ plusOneCount\(|\.length \+ [\w.]+\.reduce\(.*plusOneCount/.test(l) && !/kids/i.test(l) && !/^\s*(\/\/|\*)/.test(l))
      .map((l) => path.relative(root, f) + ' :: ' + l.trim()));
    expect(short.sort()).toEqual([
      // a maybe has no kids by design (the F-09 vocabulary)
      "src/lib/guestTally.js :: else if (s === 'maybe') { maybeRows++; maybe += 1 + plusOneCount(g); }",
      ...KNOWN_FAULTS.filter((x) => x.check === 'sum').map((x) => x.file + ' :: ' + x.site),
    ].sort());
  });

  it.each(KNOWN_FAULTS)('$id has not expired', ({ expires }) => {
    expect(Date.now()).toBeLessThan(Date.parse(expires + 'T23:59:59Z'));
  });
});

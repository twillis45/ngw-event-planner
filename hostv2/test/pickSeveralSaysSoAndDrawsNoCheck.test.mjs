// A pick-several set draws NO check (owner 12/28/2026 ~6:20 PM, "remove the check"): its chosen keys wear the ring and a heavier
// label, and the screen says several can be picked. A chosen one-of-many key draws no check either.
// THIS FILE FINDS THE SETS ITSELF (review evening 1, 1a/1b: the old count saw only sets already marked, so an unmarked one passed).
// Every control in src that says it is chosen is read from the source, and must be one of: marked data-pick-many; a plain
// "value === this key" (one of many); or named in NOT_A_SET below with why. Every add-or-drop-from-a-collection handler and every
// check mark drawn inside such a control is found the same way, so a new one fails here until it is marked or named.
// Both roots the depth look draws are read: hostv2/src and the guest kit, src/guestsKit (review 12/28). A control is also found
// by a chosen class or data attribute, by a chosen state spread onto it, or by a check drawn in it; a check held in a variable
// or handed in as a prop is followed to where it is made. The planted faults at the end of this file prove each of those.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as glyphs from '../src/glyphs.jsx';

const traverse = _traverse.default || _traverse;
const SRC = path.join(__dirname, '..', 'src');
const KIT = path.join(__dirname, '..', '..', 'src', 'guestsKit');
const where = (f) => (f.startsWith('guestsKit/') ? path.join(KIT, f.slice(10)) : path.join(SRC, f));
const read = (f) => fs.readFileSync(where(f), 'utf8');
const list = (ext) => [
  ...fs.readdirSync(SRC, { recursive: true }).map(String).filter((x) => x.endsWith(ext)),
  ...fs.readdirSync(KIT, { recursive: true }).map((x) => 'guestsKit/' + x).filter((x) => x.endsWith(ext)),
].sort();
const FILES = list('.jsx');

const SAYS = ['aria-pressed', 'aria-checked', 'aria-selected'];
const BOXES = ['Panel', 'Plate', 'Cols']; // their on= turns a layout on; nothing on them is chosen
const DONE = 'a done mark on one row, not a choice from a set';
const ONOFF = 'one key, on or off';
const ONE = 'one of many, worked out before the key';
const WRAP = 'a shared key component: the set is read at each place that uses it';

// "file <tag> expression" -> why it is not a pick-several set.
const NOT_A_SET = {
  'AfterPage.jsx <button> g.giftReceived ? \'true\' : \'false\'': DONE,
  'AfterPage.jsx <button> g.thankYouSent ? \'true\' : \'false\'': DONE,
  'CalendarSheet.jsx <button> !!it.done': DONE,
  'CalendarSheet.jsx <button> mine = useState(false)': ONOFF,
  'CalendarSheet.jsx <button> monthGrid = useState(false)': ONOFF,
  'CohostsSheet.jsx <button> !on': ONE,
  'CohostsSheet.jsx <button> on = !!roles[r.key]': ONE,
  'CreatePage.jsx <button> "true"': 'the one kind already picked',
  'CreatePage.jsx <button> listening = c': ONOFF,
  'DayPage.jsx <button> isChecked(p)': DONE,
  'DayPage.jsx <button> !!r.surprise': ONOFF,
  'DayPage.jsx <button> !!done[c.id]': DONE,
  'DayPage.jsx <button> autoClock = useState(() => readPref(\'ngw.day.autoClock\', true))': ONOFF,
  'DayPage.jsx <button> canWake && keepAwake': ONOFF,
  'DeviceNotificationsRow.jsx <button> row.on': ONOFF,
  'FlightsCockpit.jsx <button> !!on': WRAP,
  'FlightsCockpit.jsx <Chip> filt.sameDay': ONOFF,
  'FlightsCockpit.jsx <Chip> filt.noLong': ONOFF,
  'FlightsCockpit.jsx <Chip> false': 'an action chip, never chosen',
  'FlightsCockpit.jsx <Chip> filt.bags': ONOFF,
  'FlightsCockpit.jsx <input> !kept && ticked.includes(d.id)': 'a native checkbox, not a chosen button',
  'FlightsCockpit.jsx <button> "true"': 'the one fare already chosen',
  'GuestAskV2.jsx <input> optIn = useState(false)': ONOFF,
  'GuestPhotosV2.jsx <input> keepPrivate = useState(false)': ONOFF,
  'HostShellV2.jsx <input> row.accepted': 'native checkboxes on the lines read from a vendor reply',
  'HostShellV2.jsx <input> offersOptIn = useState(false)': ONOFF,
  'HostShellV2.jsx <NeuVenueKeys> null': WRAP,
  'HostShellV2.jsx <span> "true"': 'a label showing what is already set',
  'HostShellV2.jsx <button> pinned = Array.isArray(event.decisionPins) && event.decisionPins.includes(r.id)': ONOFF,
  'HostShellV2.jsx <button> !muted': ONOFF,
  'HostShellV2.jsx <button> keyClicks && !muted': ONOFF,
  'HostShellV2.jsx <button> hapticsOn = useState(() => pressPrefs().haptics)': ONOFF,
  'HostShellV2.jsx <PhotoSwitch> neuPhoto.on': ONOFF,
  'HostShellV2.jsx <button> !analyticsOff': ONOFF,
  'HostShellV2.jsx <button> got = !!(event.foodGot || {})[it.id]': DONE,
  'HostShellV2.jsx <button> !!v.isInformal': ONOFF,
  'HostShellV2.jsx <button> cur = vendorStatusIsCurrent(v, s)': ONE,
  'HostShellV2.jsx <button> !!v.surprise': ONOFF,
  'HostShellV2.jsx <button> false': 'an action chip, never chosen',
  'HostShellV2.jsx <button> !!v.balancePaid': ONOFF,
  'HostShellV2.jsx <button> chase = showsReplyTracking(event)': ONOFF,
  'InviteV2.jsx <button> on = datePicks.includes(o.id)': 'the guest date poll: checkbox rows that already say "Tick every one that works"',
  'LodgingCockpit.jsx <button> on = picked != null && String(picked) === String(id)': 'one room or name picked up, to move it (LodgingCockpit rooms)',
  'HostShellV2.jsx <button> got = !!(event.foodGot || {})[it.id]': DONE,
  'NeuAfterPage.jsx <button> pressed': DONE,
  'NeuAfterPage.jsx <Token> pressedOf(x)': DONE,
  'NeuCalendarRail.jsx <button> months = useState(false)': ONOFF,
  'NeuCalmEntry.jsx <PhotoSwitch> photo.on': ONOFF,
  'NeuDatePage.jsx <button> !pm': ONE,
  'NeuDatePage.jsx <button> pm = useState(h24 >= 12)': ONE,
  'NeuDayMorning.jsx <button> r.done': DONE,
  'NeuGuests.jsx <button> on || undefined': WRAP,
  'NeuGuests.jsx <button> on': WRAP,
  'NeuGuests.jsx <HelpingKey> helpOn = !!p.helpOn && helpN > 0 && named >= FIND_FROM': ONOFF,
  'NeuHiring.jsx <button> r.booked': ONOFF,
  'NeuHiring.jsx <button> r.diy': ONOFF,
  'NeuInviteDesign.jsx <button> sameLook(f.value, look.value)': ONE,
  'NeuInviteDesign.jsx <button> sameLook(a.value, look.value)': ONE,
  'NeuInviteDesign.jsx <button> !crestOff': ONOFF,
  'NeuMoneySheets.jsx <button> !!on': ONE,
  'NeuReplyKeys.jsx <button> !!on': WRAP,
  'NeuReplyKeys.jsx <button> on': WRAP,
  'NeuSurface.jsx <button> toggle ? pressed : undefined': WRAP,
  'NeuVenuePage.jsx <NeuVenueKeys> answered = vf.kindState === \'answered\' ? vf.placeType : null': WRAP,
  'ReceiptSheet.jsx <button> minePressed ? \'true\' : \'false\'': ONE,
  'ReceiptSheet.jsx <button> photoPressed ? \'true\' : \'false\'': ONE,
};
// The guest kit (src/guestsKit), read since review 12/28.
const KEPT = 'owner-kept: select-guests (multi-select) mode keeps its check marks';
const PLACE = 'the place you are, not an answer';
const ROW = 'the row that opens a list; what is picked shows under it';
const TOLD = 'the "I told them myself" note on one guest, on or off';
Object.assign(NOT_A_SET, {
  'guestsKit/GuestSelectBar.jsx <button> st === \'all\' ? true : st === \'some\' ? \'mixed\' : false': KEPT,
  'guestsKit/GuestsPage.jsx <button> pick.on': KEPT,
  'guestsKit/GuestsPage.jsx <Checklist> g[list]': WRAP,
  'guestsKit/GuestsPage.jsx <ListRow> g.diets': ROW,
  'guestsKit/GuestsPage.jsx <ListRow> g.allergens': ROW,
  'guestsKit/GuestsPage.jsx <button> told = isTold(guestToldMap(ev), g.id)': TOLD,
});
// Found since the test also reads a class, data attribute or spread state, and src's subfolders (review 12/28).
Object.assign(NOT_A_SET, {
  'FlightsCockpit.jsx <button> isChosen = o.status === \'chosen\'': 'the one fare already chosen',
  'TripFlights.jsx <button> o.status === \'chosen\'': 'the one fare already chosen',
  'HostShellV2.jsx <button> bi === 0': 'the recommended answer, before anything is chosen',
  'HostShellV2.jsx <button> here = shellView === id && !sheet': PLACE,
  'HostShellV2.jsx <button> here = sheet && (sheet.kind === \'bringing\' || sheet.kind === \'foodplan\' ? \'food\' : sheet.kind) === r.k': PLACE,
  'HostShellV2.jsx <button> here = dateHere && (p.id === \'datetime\' || p.id === \'date\')': PLACE,
  'HostShellV2.jsx <button> deskSel ? deskK === \'pass\' : undefined': PLACE,
  'HostShellV2.jsx <button> sheet && sheet.kind === \'help\'': PLACE,
  'HostShellV2.jsx <button> sheet && sheet.kind === \'settings\'': PLACE,
  'HostShellV2.jsx <button> detail && detail.a && String(detail.a.id) === String(a.id)': 'the one row open in the detail pane',
  'HostShellV2.jsx <button> told = isTold(guestToldMap(event), g.id)': TOLD,
  'LodgingCockpit.jsx <button> h = plan.habits[String(p.id)]': 'one person\'s early or late habit, stepped through on each tap',
  'NeuBxB.jsx <button> on': 'the one table open',
  'parity/askKit.jsx <button> !!selected': WRAP,
});
const TWICE = {
  'guestsKit/GuestsPage.jsx <ListRow> g.diets': 2,
  'guestsKit/GuestsPage.jsx <ListRow> g.allergens': 2,
  'guestsKit/GuestsPage.jsx <button> told = isTold(guestToldMap(ev), g.id)': 2,
  'NeuInviteDesign.jsx <button> sameLook(f.value, look.value)': 2,
};
// "file <tag> expression" -> why its check mark stays in the depth look.
const CHECK_STAYS = {
  'AfterPage.jsx <button> g.giftReceived ? \'true\' : \'false\'': DONE,
  'AfterPage.jsx <button> g.thankYouSent ? \'true\' : \'false\'': DONE,
  'HostShellV2.jsx <button> got = !!(event.foodGot || {})[it.id]': DONE,
  'NeuAfterPage.jsx <button> pressed': DONE,
  'ShellMenuSheet.jsx <button> stage === s': 'the place you are ("You’re here"), not an answer; the side menu is left as it is (owner 12/28)',
  'InviteV2.jsx <button> on = datePicks.includes(o.id)': 'the guest invite, not the depth look: there is no ring there to replace its box. Open for the owner',
  'InviteV2.jsx <div> on = lodgingPick === o.id': 'the guest invite, not the depth look: there is no ring there to replace its mark. Open for the owner',
};
// Checks still drawn. KEPT and OWN are the owner's rulings (12/28); DONE marks a row done.
const OWN = 'owner-kept: the look on your invite in the "all looks" grid, and the "I told them myself" note';
Object.assign(CHECK_STAYS, {
  'guestsKit/GuestSelectBar.jsx <button> st === \'all\' ? true : st === \'some\' ? \'mixed\' : false': KEPT,
  'guestsKit/GuestsPage.jsx <button> pick.on': KEPT,
  'guestsKit/LooksDeck.jsx <button> check <span className="lk-check" aria-hidden="true">': OWN,
  'guestsKit/GuestsPage.jsx <button> told = isTold(guestToldMap(ev), g.id)': OWN, // both layouts
  'HostShellV2.jsx <button> told = isTold(guestToldMap(event), g.id)': OWN, // the same note in the host shell
  'guestsKit/GuestsPage.jsx <button> check ✓': DONE,
  'guestsKit/PartPage.jsx <button> check ✓': DONE,
  'HostShellV2.jsx <button> check ✓': DONE,
  'NeuVpDay.jsx <button> check <Glyph name="tick" tone="ok" size={13} />': DONE,
  'NeuVpParts.jsx <button> check <Glyph name="tick" size={12} />': DONE,
  'PlanSwitcherSheet.jsx <button> check <span className="sl-tick">': PLACE,
});
// "file collection" -> a handler that adds or drops one item. 'marked' = the file's keys for it carry data-pick-many.
const TOGGLES = {
  'FlightsCockpit.jsx t': 'native checkboxes on pasted fares (input type=checkbox), not chosen buttons',
  'FlightsCockpit.jsx picked': 'marked',
  'HostShellV2.jsx cur': 'pinning a decision to the top: one key per row, not a set of answers',
  'HostShellV2.jsx pick': 'marked',
  'InviteV2.jsx p': 'the guest date poll: checkbox rows that already say "Tick every one that works"',
  'InviteV2.jsx s': 'marked',
  'LodgingCockpit.jsx on': 'marked',
  'LodgingCockpit.jsx pick': 'marked',
  'MustHaves.jsx on': 'marked',
};
// file -> [data-pick-many sites, places it says "Pick all that apply" (PICK_ALL)]. CompactOptions' line is handed in by
// PairTravelers (allergies already say "Pick every one that applies"); the lodging compare chips are pick TWO, so "all that
// apply" would be untrue there; MONEY_CUTS are drawn in NeuMoneySheets and handed their picks by HostShellV2. Money's two layouts draw one key (PartsKitV2 wayKey)
// and each says it; its picks are the plan's skipped lines (owner 12/29), so no add-or-drop handler of their own.
const SETS = {
  'CompactOptions.jsx': [1, 0], 'PairTravelers.jsx': [0, 1], 'HostShellV2.jsx': [5, 5], 'FlightsCockpit.jsx': [5, 4],
  // 1/2/2027: the diets and allergy answers in Calls and on Next step are lists too. The kit's question takes its line from CallsPartPage.
  'NeuCalls.jsx': [1, 1], 'guestsKit/PartPage.jsx': [1, 0],
  'LodgingCockpit.jsx': [5, 2], 'MustHaves.jsx': [2, 1], 'PartsKitV2.jsx': [1, 2], 'NeuMoneySheets.jsx': [1, 1], 'InviteV2.jsx': [1, 1],
  // a guest's Allergies and Diet lists (one component, drawn for both)
  'guestsKit/GuestsPage.jsx': [1, 1],
};

const flat = (s) => s.replace(/\s+/g, ' ').trim();
const parsed = (s) => parse(s, { sourceType: 'module', plugins: ['jsx'] });

const LITERALS = ['StringLiteral', 'NumericLiteral', 'BooleanLiteral', 'NullLiteral'];
const bound = (node, scope) => {
  const b = node && node.type === 'Identifier' && scope.getBinding(node.name);
  return b && b.path.node.type === 'VariableDeclarator' && b.path.node.id.type === 'Identifier' && b.path.node.init ? b : null;
};
const isConstant = (node, scope) => {
  if (!node) return false;
  if (LITERALS.includes(node.type) || (node.type === 'Identifier' && node.name === 'undefined')) return true;
  if (node.type === 'TemplateLiteral') return !node.expressions.length;
  const b = bound(node, scope);
  return !!b && LITERALS.includes(b.path.node.init.type);
};
// Is this a value looked up FOR THIS KEY (m[x], m.get(x), the row's own field inside a .map)? Then the key decides its own state.
const perKey = (node, scope, depth = 0) => {
  if (!node || typeof node.type !== 'string' || depth > 4) return false;
  if (/MemberExpression$/.test(node.type) && node.computed && node.property.type !== 'NumericLiteral') return true;
  if (/CallExpression$/.test(node.type) && node.callee.property && node.callee.property.name === 'get') return true;
  if (node.type === 'Identifier') {
    const b = scope.getBinding(node.name);
    if (!b) return false;
    if (b.kind === 'param') {
      const up = b.scope.path.parentPath;
      return !!up && up.isCallExpression() && ['map', 'flatMap', 'forEach'].includes(up.node.callee.property && up.node.callee.property.name);
    }
    const c = bound(node, scope);
    return !!c && perKey(c.path.node.init, c.scope, depth + 1);
  }
  return Object.entries(node).some(([k, v]) => !(k === 'property' && !node.computed) && [].concat(v).some((x) => x && typeof x.type === 'string' && perKey(x, scope, depth)));
};

// Is this expression "the value is this key" (one of many)? Follows a const to what it was made from.
function isOne(node, scope, depth = 0) {
  if (!node || depth > 3) return false;
  if (node.type === 'BinaryExpression' && node.operator === '===') {
    // m[x] === 'yes' is each key asking about itself, so it is a set, not one of many
    const sides = [node.left, node.right];
    if (sides.some((x, i) => isConstant(x, scope) && perKey(sides[1 - i], scope))) return false;
    return !sides.some((x) => (x.type === 'BooleanLiteral') || /\.(includes|has|indexOf|some|find)\(/.test(JSON.stringify(x.type === 'CallExpression' ? '.' + (x.callee.property || {}).name + '(' : '')));
  }
  if (node.type === 'LogicalExpression') return isOne(node.left, scope, depth) && isOne(node.right, scope, depth);
  if (node.type === 'UnaryExpression' && node.operator === '!') return false;
  if (node.type === 'ConditionalExpression') return [node.consequent, node.alternate].every((x) => (x.type === 'Identifier' && x.name === 'undefined') || isOne(x, scope, depth));
  if (node.type === 'Identifier') {
    const b = bound(node, scope);
    return !!b && isOne(b.path.node.init, b.scope, depth + 1);
  }
  return false;
}

// the classes and attributes the depth look's selected recipe reads (neu-selected.css), and the kit's own pick classes
const CHOSEN_CLASS = /(^|\s)(on|is-on|sel|selected|chosen|is-selected|is-active|active|picked|is-picked|pick|is-pick)(\s|$)/;
const CHOSEN_DATA = ['data-selected', 'data-picked', 'data-on'];
// { the condition } under which a className turns a chosen class on, or null
function classState(node) {
  if (!node || typeof node.type !== 'string') return null;
  const has = (x) => !!x && ((x.type === 'StringLiteral' && CHOSEN_CLASS.test(x.value)) || (x.type === 'TemplateLiteral' && x.quasis.some((q) => CHOSEN_CLASS.test(q.value.raw))));
  if (node.type === 'ConditionalExpression' && (has(node.consequent) || has(node.alternate))) return node.test;
  if (node.type === 'LogicalExpression' && node.operator === '&&' && has(node.right)) return node.left;
  for (const v of Object.values(node)) for (const x of [].concat(v)) { const t = x && typeof x.type === 'string' && classState(x); if (t) return t; }
  return null;
}
// the chosen state carried by a spread: {...(pick ? { role: 'checkbox', 'aria-checked': pick.on } : { 'aria-selected': sel })}
function spread(node, out = {}) {
  if (!node) return out;
  if (node.type === 'ObjectExpression') {
    for (const q of node.properties) {
      const k = q.key && (q.key.value || q.key.name);
      if (SAYS.includes(k) && !out[k]) out[k] = { value: q.value };
    }
  }
  if (node.type === 'ConditionalExpression') { spread(node.consequent, out); spread(node.alternate, out); }
  if (node.type === 'LogicalExpression') spread(node.right, out);
  return out;
}

const CHECK = /[✓✔☑✅]/;
const CHECK_CLASS = /className=\{?\s*['"][^'"]*\b[\w-]*(tick|check|chk|datebox|-box)\b/;

// files: [name, source][]
function analyze(files) {
  const asts = files.map(([f, s]) => [f, s, parsed(s)]);
  // every <Name prop=...> call, so a check handed to a shared key as a prop is read where it is made
  const uses = {};
  for (const [, s, ast] of asts) {
    traverse(ast, { JSXElement(p) { const n = p.node.openingElement.name.name; if (/^[A-Z]/.test(n || '')) (uses[n] = uses[n] || []).push({ p, s }); } });
  }
  const sites = [], toggles = new Set();
  for (const [f, s, ast] of asts) {
    const src = (n) => s.slice(n.start, n.end);
    // the check marks a node draws; text = the source the node is in
    const marksIn = (root, scope0, text0) => {
      const marks = [], sometimes = new Set(), seen = new Set();
      let cond = 0; // inside a ternary or &&: the mark comes and goes, so it says something is chosen
      const put = (m) => { marks.push(m); if (cond) sometimes.add(m); };
      const draw = (n, scope, text) => {
        if (!n || typeof n.type !== 'string' || seen.has(n)) return;
        seen.add(n);
        const go = (x) => draw(x, scope, text);
        switch (n.type) {
          case 'StringLiteral': case 'JSXText': if (CHECK.test(n.value)) put(flat(n.value)); return;
          case 'TemplateLiteral': n.quasis.forEach((q) => { if (CHECK.test(q.value.cooked || '')) put(flat(q.value.cooked)); }); n.expressions.forEach(go); return;
          case 'JSXExpressionContainer': go(n.expression); return;
          case 'JSXFragment': n.children.forEach(go); return;
          case 'JSXElement': {
            const o = n.openingElement;
            if (o.attributes.some((a) => a.name && a.name.name === 'data-sel-mark')) return;
            const attrs = text.slice(o.start, o.end);
            if (/name=(\{\s*)?["']tick["']/.test(attrs) || CHECK_CLASS.test(attrs.replace(/\bbop-tick\b/g, ''))) put(flat(attrs)); // bop-tick is the budget bar's marker, not a check
            for (const a of o.attributes) if (a.type === 'JSXAttribute' && !/^(on[A-Z]|aria-|data-|key$|className$|style$)/.test(a.name.name)) go(a.value);
            if (/^[A-Z]/.test(o.name.name || '')) { const b = scope.getBinding(o.name.name); if (b && b.kind !== 'module') follow(o.name.name, scope, text); }
            n.children.forEach(go); return;
          }
          case 'ConditionalExpression': cond++; go(n.consequent); go(n.alternate); cond--; return;
          case 'BinaryExpression': if (!['===', '!==', '==', '!='].includes(n.operator)) { go(n.left); go(n.right); } return;
          case 'LogicalExpression': cond++; go(n.left); go(n.right); cond--; return;
          case 'ArrayExpression': n.elements.forEach(go); return;
          case 'ObjectExpression': n.properties.forEach((q) => go(q.value)); return;
          case 'MemberExpression': case 'OptionalMemberExpression': go(n.object); return;
          case 'CallExpression': case 'OptionalCallExpression':
            if (n.callee.type === 'Identifier') follow(n.callee.name, scope, text); else go(n.callee.object);
            n.arguments.filter((x) => /Function/.test(x.type)).forEach(go); return;
          case 'ArrowFunctionExpression': case 'FunctionExpression': case 'FunctionDeclaration': go(n.body); return;
          case 'BlockStatement': n.body.forEach(go); return;
          case 'ReturnStatement': go(n.argument); return;
          case 'IfStatement': go(n.consequent); go(n.alternate); return;
          case 'Identifier': follow(n.name, scope, text); return;
          default:
        }
      };
      const follow = (name, scope, text) => {
        const b = scope.getBinding(name);
        if (!b) return;
        const d = b.path.node;
        if (b.kind === 'param') {
          // a prop: read every place that hands it in; a .map item: read the list it came from
          const fn = b.scope.path, up = fn.parentPath;
          if (up && up.isCallExpression() && up.node.callee.object) draw(up.node.callee.object, up.scope, text);
          const owner = (fn.node.id && fn.node.id.name) || (up && up.isVariableDeclarator() && up.node.id.name);
          for (const u of uses[owner] || []) {
            for (const a of u.p.node.openingElement.attributes) if (a.type === 'JSXAttribute' && a.name.name === name) draw(a.value, u.p.scope, u.s);
            if (name === 'children') u.p.node.children.forEach((c) => draw(c, u.p.scope, u.s));
          }
          return;
        }
        if (d.type === 'VariableDeclarator') draw(d.init, b.scope, text);
        else if (d.type === 'FunctionDeclaration') draw(d, b.scope, text);
        else if (b.kind === 'module') {
          const from = b.path.parentPath.node.source.value;
          if (!from.startsWith('.')) return;
          const base = path.posix.join(path.posix.dirname(f), from);
          const hit = [base, base + '.js', base + '.jsx'].find((x) => files.some(([g]) => g === x) || (/\.jsx?$/.test(x) && fs.existsSync(where(x))));
          if (!hit) return;
          const code = (files.find(([g]) => g === hit) || [])[1] || read(hit);
          traverse(parsed(code), { Program(q) { const e = q.scope.getBinding(d.imported ? d.imported.name : name); if (e) { if (e.path.node.type === 'VariableDeclarator') draw(e.path.node.init, e.scope, code); else draw(e.path.node, e.scope, code); } q.stop(); } });
        }
      };
      draw(root, scope0, text0);
      return { marks, sometimes: marks.filter((m) => sometimes.has(m)) };
    };
    traverse(ast, {
      JSXElement(p) {
        const o = p.node.openingElement, tag = src(o.name);
        const at = {};
        for (const a of o.attributes) if (a.type === 'JSXSpreadAttribute') Object.assign(at, spread(a.argument));
        for (const a of o.attributes) if (a.type === 'JSXAttribute') at[a.name.name] = a;
        if (at.role && at.role.value && at.role.value.value === 'switch') return; // a switch is on or off
        const pressable = tag === 'button' || tag === 'a' || /^(button|radio|checkbox|option|tab|menuitem\w*)$/.test((at.role && at.role.value && at.role.value.value) || '') || (/^[A-Z]/.test(tag) && !!at.onClick); // a key; a div that only catches taps is not
        const key = SAYS.find((k) => at[k]) || (/^[A-Z]/.test(tag) && !BOXES.includes(tag) && ['pressed', 'on'].find((k) => at[k]))
          || (at.type && at.type.value && at.type.value.value === 'checkbox' && 'checked')
          || (at.role && at.role.value && at.role.value.value === 'checkbox' && 'aria-checked')
          || (pressable && CHOSEN_DATA.find((k) => at[k]));
        const byClass = !key && pressable && at.className && at.className.value && classState(at.className.value);
        const marks = [], sometimes = [];
        if (key || byClass || pressable) for (const c of [...p.node.children, ...(key && at[key] ? o.attributes.filter((a) => a.type === 'JSXAttribute' && ['check', 'mark', 'icon', 'label'].includes(a.name.name)).map((a) => a.value) : [])]) { const got = marksIn(c, p.scope, s); marks.push(...got.marks); sometimes.push(...got.sometimes); }
        // no state said at all: a key that draws a check only some of the time is still a chosen control
        if (!(key && at[key]) && !byClass) { if (!sometimes.length) return; marks.splice(0, marks.length, ...sometimes); }
        const v = key && at[key] ? at[key].value : null;
        const expr = byClass || (v && v.type === 'JSXExpressionContainer' ? v.expression : v);
        // a name says nothing by itself, so what the const was made from is part of the control's name here
        const b = expr && expr.type === 'Identifier' && p.scope.getBinding(expr.name);
        const from = b && b.path.node.type === 'VariableDeclarator' && b.path.node.init ? ' = ' + flat(src(b.path.node.init)) : '';
        const name = expr ? flat(src(expr)) + from : (key ? 'true' : 'check ' + (marks[0] || '').slice(0, 60));
        sites.push({
          file: f, line: o.loc.start.line, id: f + ' <' + tag + '> ' + name, many: !!at['data-pick-many'],
          // a radio is one of many by what it is
          one: ['radio', 'menuitemradio'].includes(at.role && at.role.value && at.role.value.value) || isOne(expr, p.scope), marks,
          stated: !!(key || byClass),
        });
      },
      ConditionalExpression(p) {
        const { consequent: a, alternate: b } = p.node;
        const drop = (x) => x.type === 'CallExpression' && x.callee.property && x.callee.property.name === 'filter' && x.callee.object.type === 'Identifier';
        const add = (x) => x.type === 'ArrayExpression' && x.elements.some((e) => e && e.type === 'SpreadElement');
        if (drop(a) && add(b)) toggles.add(f + ' ' + a.callee.object.name);
      },
      IfStatement(p) {
        const t = src(p.node), m = /^if \((\w+)\.has\([^)]*\)\)\s*\1\.delete\(/.exec(t);
        if (m) toggles.add(f + ' ' + m[1]);
      },
    });
  }
  return { sites, toggles };
}

const loose = (all) => all.filter((x) => x.stated && !x.many && !x.one && !NOT_A_SET[x.id]);
const drawn = (all) => all.filter((x) => x.marks.length && !CHECK_STAYS[x.id]);
const { sites, toggles } = analyze(FILES.map((f) => [f, read(f)]));

describe('pick-several sets say so and draw no check', () => {
  it('every chosen control is marked, or is one of many, or is named with why not', () => {
    expect(loose(sites).map((x) => x.id + '  (line ' + x.line + ')'), 'mark it data-pick-many and say "Pick all that apply", or name it in NOT_A_SET with why').toEqual([]);
    // one name covers one control: a second control that reads the same must be counted on purpose (TWICE)
    const n = {};
    for (const x of sites) if (x.stated && !x.many && !x.one) n[x.id] = (n[x.id] || 0) + 1;
    expect(n).toEqual(Object.fromEntries(Object.keys(NOT_A_SET).map((k) => [k, TWICE[k] || 1])));
  });
  it('every add-or-drop handler has marked keys, or is named with why not', () => {
    expect([...toggles].sort()).toEqual(Object.keys(TOGGLES).sort());
    const bare = Object.entries(TOGGLES).filter(([k, v]) => v === 'marked' && !SETS[k.split(' ')[0]]);
    expect(bare).toEqual([]);
  });
  it('the marked sets, and each one says several can be picked', () => {
    const found = {};
    for (const f of FILES) {
      const s = read(f), marks = (s.match(/data-pick-many=/g) || []).length, said = (s.match(/\{PICK_ALL\}|note: PICK_ALL/g) || []).length;
      if (marks || said) found[f] = [marks, said];
    }
    expect(found).toEqual(SETS);
    // one constant for both apps' files: the kit is in src, so it lives in src/lib and hostv2/src/pickAll.js hands it on
    expect(fs.readFileSync(path.join(KIT, '..', 'lib', 'pickAll.js'), 'utf8')).toContain("export const PICK_ALL = 'Pick all that apply';");
    expect(read('pickAll.js')).toContain("export { PICK_ALL } from '@app/lib/pickAll.js';");
  });
  it('no chosen control draws a check in the depth look', () => {
    expect(drawn(sites).map((x) => x.id + '  (line ' + x.line + ')  ' + x.marks[0]), 'give the mark data-sel-mark, or name the control in CHECK_STAYS with why').toEqual([]);
    expect(Object.keys(CHECK_STAYS).filter((k) => !sites.some((x) => x.id === k && x.marks.length))).toEqual([]);
    expect(read('neu-selected.css')).toMatch(/\[data-neu\] \[data-sel-mark\]\{ display:none !important; \}/);
  });
  it('under forced colors, which drop the ring, the marks come back and every other chosen key draws one', () => {
    const css = read('neu-selected.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const block = (q) => { const i = css.indexOf('@media (forced-colors: ' + q + '){'); expect(i, q).toBeGreaterThan(-1); let d = 0; for (let k = css.indexOf('{', i); k < css.length; k++) { if (css[k] === '{') d++; else if (css[k] === '}' && !--d) return css.slice(i, k + 1); } return ''; };
    // the hiding rules are only for normal colors: none of them is left outside that block
    expect(block('none')).toContain('[data-sel-mark]{ display:none !important; }');
    expect(css.replace(block('none'), '')).not.toMatch(/\[data-sel-mark\]\{ display:none|content:none/);
    const on = block('active');
    for (const state of ['[aria-pressed="true"]', '[aria-checked="true"]', '[aria-current]:not([aria-current="false"])', '.is-on', '.selected']) expect(on, state).toContain(state);
    // the check is the family's own tick (glyphs.jsx), drawn as a mask in the system ink, not a text character (12/29)
    expect(on).toContain('content:"\\00a0" !important');
    expect(on).toContain('forced-color-adjust:none;');
    expect(on).toContain('background:CanvasText !important;');
    expect(on).toContain('-webkit-mask:var(--neu-gl-tick) center/contain no-repeat !important;');
    expect(on).toMatch(/[\s;]mask:var\(--neu-gl-tick\) center\/contain no-repeat !important;/);
    expect(on).toContain(':not(:has([data-sel-mark], .chk, .check, .lk-check, .ged-box, .fcheck))'); // never two checks
  });
  it('that mask is the tick the shell draws everywhere else', () => {
    const drawn = renderToStaticMarkup(createElement(glyphs.Glyph, { name: 'tick' })).match(/ d="([^"]+)"/)[1];
    const url = glyphs.glyphMask('tick');
    expect(url).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(decodeURIComponent(url)).toContain("d='" + drawn + "'");
  });
  it('a check drawn by a stylesheet on a chosen control is taken off in the depth look', () => {
    const rules = [];
    for (const f of list('.css')) {
      for (const m of read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*content:\s*["'](?:✓|\\2713)[^{}]*\}/g)) {
        if (/aria-(pressed|checked|selected)="true"/.test(m[1])) rules.push(m[1].trim());
      }
    }
    const css = read('neu-selected.css');
    expect(rules.filter((sel) => !css.includes('[data-neu] ' + sel + '{ content:none; }'))).toEqual([]);
  });
  it('no reserved slot; every chosen button (one-of-many too, owner 12/28) is heavier without growing', () => {
    const css = read('neu-selected.css');
    expect(css).not.toMatch(/\[data-pick-many\][^{]*::(before|after)/);
    expect(css).not.toMatch(/neu-sz-pick(Slot|End|At|W|H|Line)\b/);
    // one declaration, inside the one selected recipe (so rail, Your plan and the tab pill, which it skips, keep their weight)
    expect(css.match(/-webkit-text-stroke:/g)).toHaveLength(1);
    expect(css).toMatch(/:not\(\.srail-place, \.srail-row, \.yp-row, \[data-sel-own\]\)\{[^}]*-webkit-text-stroke:var\(--neu-sz-pickBold\) currentColor;[^}]*\}/);
  });
});

// THE FAULTS THE REVIEW PLANTED (12/28), and their near neighbours, each written here and required to be caught.
describe('a planted fault is caught', () => {
  const run = (body) => analyze([['Planted.jsx', 'export default function P({ xs, m, on, t, flip }) {\n' + body + '\n}']]).sites;
  it('an unmarked set that asks m[x] === \'yes\'', () => {
    for (const test of ["m[x] === 'yes'", "'yes' === m[x]", "(m[x] || '') === 'yes'", "m.get(x) === 'yes'", "x.state === 'yes'"]) {
      const all = run("return xs.map((x) => <button key={x} aria-pressed={" + test + "} onClick={() => flip(x)}>{x}</button>);");
      expect(loose(all).length, test).toBe(1);
    }
    expect(loose(run("return xs.map((x) => <button key={x} aria-pressed={t === x}>{x}</button>);"))).toEqual([]);
    expect(loose(run("return <button aria-pressed={t === 'guests'}>Guests</button>;"))).toEqual([]);
  });
  it('a set told apart by its class only, with a check', () => {
    for (const cls of ["'chip' + (on.includes(x) ? ' on' : '')", "`chip ${on.includes(x) ? 'is-picked' : ''}`", "'chip' + (on.includes(x) ? ' lit' : '')"]) {
      const all = run("return xs.map((x) => <button key={x} className={" + cls + "} onClick={() => flip(x)}>{x}{on.includes(x) ? <span>✓</span> : null}</button>);");
      expect(drawn(all).length, cls).toBe(1);
    }
    expect(loose(run("return xs.map((x) => <button key={x} className={'chip' + (on.includes(x) ? ' on' : '')} onClick={() => flip(x)}>{x}</button>);")).length).toBe(1);
  });
  it('a check handed in as a variable or a prop', () => {
    const key = (inner) => "return xs.map((x) => <button key={x} aria-pressed={t === x}>{x}" + inner + "</button>);";
    expect(drawn(run("const mark = '✓';\n" + key('{t === x ? mark : null}'))).length, 'a const').toBe(1);
    expect(drawn(run("const mark = <Glyph name=\"tick\" />;\n" + key('{t === x && mark}'))).length, 'an element').toBe(1);
    expect(drawn(run("return xs.map((x) => { const mark = t === x ? ' ✓' : ''; return <button key={x} aria-pressed={t === x}>{x + mark}</button>; });")).length, 'joined to the label').toBe(1);
    const prop = analyze([['Planted.jsx', "function Key({ on, mark }) { return <button aria-pressed={on}>{mark}</button>; }\nexport const P = () => <Key on mark=\"✓\" />;"]]).sites;
    expect(drawn(prop).length, 'a prop').toBeGreaterThan(0);
    const imported = analyze([['marks.js', "export const TICK = '✓';"], ['Planted.jsx', "import { TICK } from './marks';\nexport const P = ({ on }) => <button aria-pressed={on}>{on ? TICK : null}</button>;"]]).sites;
    expect(drawn(imported).length, 'an import').toBe(1);
    expect(drawn(run("const mark = <span data-sel-mark=\"\">✓</span>;\n" + key('{t === x ? mark : null}')))).toEqual([]);
  });
});

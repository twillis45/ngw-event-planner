// ─── THE LIB'S COPY STOPS SHOUTING (owner, 12/2/2026: "Yes, two steps for capitals") ─
//
// Step 1 took The Day's labels and "COMMONLY FORGOTTEN" (noCapitalsInTheShell).
// Step 2 sentence-cased the playbooks' shouted words ("Do NOT thaw", "a SUM of
// separately-priced…", "CONFIDENCE IS LOW ON PURPOSE") — the notes, steps and
// tips a host reads. What is left in src/lib's string values is counted here and
// may only fall: price provenance, governance and engine notes, some of which a
// host may never see, are taken a file at a time, each with its own tests.
//
// A word counts when it is two or more capitals inside a string that also has
// lowercase words and a space (prose), and it is not an acronym or a brand.
// Comments and keys are not strings and are not counted.
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
import { isCodeTable } from './fixtures/codeTables.mjs';

// Acronyms, initialisms and brands, written in capitals in ordinary prose.
const KEEP = new Set(('CBP FMM SIM STEP AFBF AMS AV BBQ BEO BLS BTU COI DC DIY DJ DMI DMV ER FTC HDMI HEIC IFAS III IQF JPEG LED LSU MC MD MFA NA NBA NBC NFL NFPA NHL NPR NRF OTC PA PNG PROLOSO PTO RFP ROI RSVP RSVPS SKYY SPF TV UF UFC US USB USDA USFA CPI CDC FSIS SME NCO AM PM OK ID QR PDF CSV ICS BYOB USA FAQ TBD ASAP URL SMS API HOA ZIP GPS EV ADA FDA NOAA HVAC VIP CPR AED EMT ETA RV UK EU NYC LA IPA AF DD KCR HT NB ERS EA MIL ICA PIC CFB RAM XL INIU RAPICCA PTA GF CRM CFPB PPV CAPTCHA UV SKU HTTP HTTPS NHTSA PCMA MPI WTOP JBL UAE FARS JAMA NCMEC KPBS MLB NCAA ESPN BYO GOYA FIJI NYE NGW NIH NIAAA ABC BC FARE SRAC').split(' '));
// 12/31/2026: ABC and BC are extinguisher classes; FARE and SRAC are the publishers' names.
// US state and territory codes ("Austin, TX") are abbreviations too.
'AL AK AZ AR CA CO CT DE FL GA HI IA IL IN KS KY LA ME MA MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR RI SC SD TN TX UT VA VT WA WI WV WY PR GU VI'.split(' ').forEach((c) => KEEP.add(c));
// Two or more capitals, with an all-capital part after an apostrophe ("DON'T");
// "USDA's", "S'mores" and "I've" are not shouting.
const shouted = (s) => (s.match(/\b[A-Z]{2,}(?:['’][A-Z]+)?\b/g) || []).filter((w) => !KEEP.has(w) && !KEEP.has(w.replace(/['’]S$/, '')));

const LIB = path.resolve(__dirname, '..');
const files = (d, out = []) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { if (f !== '__tests__' && f !== 'node_modules') files(p, out); }
    // CODE_TABLE_REASON: place and airport tables are codes, not copy (one list, fixtures/codeTables.mjs).
    else if (/\.js$/.test(f) && !/\.test\.js$/.test(f) && !isCodeTable(f)) out.push(p);
  }
  return out;
};

const count = (src) => {
  let ast;
  try { ast = parse(src, { sourceType: 'module', plugins: ['jsx'] }); } catch { return 0; }
  let n = 0;
  const visit = (node, parent, key) => {
    if (!node || typeof node.type !== 'string') return;
    const prose = (s) => /[a-z]/.test(s) && /\s/.test(s);
    if (node.type === 'StringLiteral' && !(parent && parent.type === 'ObjectProperty' && key === 'key') && !(parent && parent.type === 'ImportDeclaration') && prose(node.value)) n += shouted(node.value).length;
    if (node.type === 'TemplateElement' && prose(node.value.cooked || '')) n += shouted(node.value.cooked || '').length;
    for (const k of Object.keys(node)) {
      if (k === 'loc' || k === 'start' || k === 'end' || k === 'leadingComments' || k === 'trailingComments') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach((c) => visit(c, node, k)); else if (v && typeof v.type === 'string') visit(v, node, k);
    }
  };
  visit(ast.program, null, null);
  return n;
};

// Measured 12/2/2026, after the playbooks pass. LOWER THIS, NEVER RAISE IT.
// Measured 12/2/2026 after the playbooks were sentence-cased. Most of what is left is
// price-provenance claims and notes (costProvenance, moneyProvenance) that no
// host screen renders: hostv2 reads only moneyDisclosure().mustMark.
// 12/24/2026: 1088 -> 1087 after the sweep below came back to its 12/2 number: the airport and place tables
// are code tables (fixtures/codeTables.mjs); the real shouting in statusBasis.js (DIETS, ALLERGIES) and
// moneyProvenance.js (HOST) was lowercased (-3); SIM, STEP, FMM and CBP are acronyms, kept (STEP also
// appeared in costProvenance.js). Net 1087 measured, not 1088.
// 1087 -> 1083 (12/24/2026): 'DELIVERY IS THE STEP CHANGE' (costProvenance.js:764) was lowercased so the STEP
// acronym entry does not mask a real shout; the count is measured, never slack.
// 1083 -> 1070 (12/30/2026): the AI failure messages in aiProxy.js became one sentence, AI_DOWN; measured.
// 1083 -> 1072 (12/30/2026): the corrected source records are written in sentence case.
// Both together: 1059, measured on the merged tree.
// 1059 -> 1054 (12/31/2026, safety wording): the rewritten lines carry fewer capitals; measured.
const BASELINE = 1054;

describe('the lib’s copy does not shout', () => {
  const perFile = files(LIB).map((f) => [path.relative(LIB, f), count(fs.readFileSync(f, 'utf8'))]).filter(([, n]) => n);
  const total = perFile.reduce((a, [, n]) => a + n, 0);

  test('the playbooks’ notes, steps and tips are in sentence case', () => {
    expect(perFile.filter(([f]) => /^playbooks\/data\//.test(f))).toEqual([]);
  });

  test('what is left only falls', () => {
    const worst = perFile.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([f, n]) => `${f} ${n}`).join(', ');
    if (total > BASELINE) throw new Error(`Shouted words in src/lib's copy went UP: ${total} vs ${BASELINE}. Most: ${worst}`);
    if (total < BASELINE) throw new Error(`Shouted words went DOWN: ${total} vs ${BASELINE} — lower BASELINE to lock it in.`);
    expect(total).toBe(BASELINE);
  });

  test('the counter bites', () => {
    expect(count("const a = 'Do NOT thaw it';")).toBe(1);
    expect(count("const a = 'BLS puts it at $2';")).toBe(0);
    expect(count("// SHOUTED COMMENT\nconst a = 'fine';")).toBe(0);
    expect(count("const a = { NOT_A_STRING: 'calm words' };")).toBe(0);
    expect(count("const a = \"USDA's outlook, S'mores, I've eaten\";")).toBe(0);
    expect(count("const a = \"you DON'T need it\";")).toBe(1);
  });

  test('only the code tables are skipped; any other shouted file is still read', () => {
    const read = files(LIB).map((f) => path.relative(LIB, f));
    for (const t of ['usCities.js', 'usCitiesFull.js', 'dotAirfareRates.js', 'airportsWorld.js']) expect(read).not.toContain(t);
    expect(read).toContain('knowledge/costProvenance.js');
    expect(isCodeTable('airportsWorld.js')).toBe(true);
    expect(isCodeTable('src/lib/knowledge/costProvenance.js')).toBe(false);
    expect(isCodeTable('src/lib/airportsWorldCopy.js')).toBe(false);
  });
});

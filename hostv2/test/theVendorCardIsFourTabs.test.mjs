// ─── THE VENDOR CARD IN FOUR TABS, AND ITS ⋯ SHEET (canvas HR5–HR8 and HR12; owner 12/10/2026, HR workflow) ──────
// Source-text tests (the house style). Under ?neu=1 the opened vendor card shows one of Status | The day | Money |
// Paperwork at a time; every group the card already had belongs to exactly one tab, nothing is dropped; the chosen tab
// is remembered per vendor and the card opens on the tab the vendor's next action points at. Removing a vendor is a
// hold in the ⋯ sheet (red is kept for that), with the board's sentence. The classic look keeps its tap and its layout.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const shell = read('HostShellV2.jsx');
const CSS = read('neu-hiring-card.css');
const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

describe('the four tabs (HR5–HR8)', () => {
  it('are Status, The day, Money, Paperwork, drawn only in the depth look on the open card', () => {
    expect(shell).toContain("const VENDOR_TABS = [['status', 'Status'], ['day', 'The day'], ['money', 'Money'], ['papers', 'Paperwork']];");
    expect(shell).toContain('{neuMode && isOpen && (\n                            <div className="neu-vc-tabs" role="tablist"');
    expect(shell).toContain('data-vtab-on={neuMode && isOpen ? vTabNow : undefined}');
  });
  it('every group of the card belongs to exactly one tab, as the brief maps them', () => {
    const map = { who: 'status', stands: 'status', reach: 'status', said: 'status', day: 'day', money: 'money', papers: 'papers' };
    for (const [g, t] of Object.entries(map)) expect(shell).toContain(`<div className="vd-group" data-vgroup="${g}" data-vtab="${t}">`);
    // sending the details belongs to the day
    expect(shell).toContain('<div className="vd-send" data-vtab="day">');
    expect(shell).toContain('data-vbrief-panel={v.id} data-vtab="day"');
  });
  it('a friend helping out gets Status and The day only (no money or paperwork, standing rule 2026-08-07)', () => {
    expect(shell).toContain("const vTabKeys = v.isInformal ? ['status', 'day'] : ['status', 'day', 'money', 'papers'];");
  });
  it('remembers the chosen tab per vendor, and opens on the tab the next action points at', () => {
    expect(shell).toContain('const [vendorTab, setVendorTab] = useState({});');
    expect(shell).toContain('setVendorTab(m => ({ ...m, [v.id]: k }))');
    expect(shell).toContain('vendorTab[v.id] || VENDOR_SOURCE_TAB[na && na.sourceCategory]');
    expect(shell).toContain("const VENDOR_SOURCE_TAB = { booking: 'status', communication: 'status', logistics: 'day', financial: 'money', closeout: 'money', coi: 'papers', documents: 'papers' };");
  });
  it('"go to the control" lands the control\'s tab first, so it is never hidden behind another tab', () => {
    expect(shell).toContain("const VENDOR_ANCHOR_TAB = { booking: 'status', contact: 'status', arrival: 'day', money: 'money', coi: 'papers', contract: 'papers' };");
    expect(shell).toContain('if (neuMode && VENDOR_ANCHOR_TAB[anchor]) setVendorTab(m => ({ ...m, [vendorId]: VENDOR_ANCHOR_TAB[anchor] }));');
  });
  it('hides the other tabs\' groups with CSS, not by taking them out of the card', () => {
    for (const t of ['status', 'day', 'money', 'papers']) expect(css).toContain(`.vc-more[data-vtab-on="${t}"] [data-vtab]:not([data-vtab="${t}"])`);
    expect(css).toContain('display:none !important;');
  });
});

describe('money and the day keep what they had and add only the vendor\'s own figures (HR6, HR7)', () => {
  it('Money still has agreed to pay, deposit, balance worked out, pay-by date, the draft and the holds', () => {
    for (const s of ['Agreed to pay ($)', 'Deposit ($)', 'data-vendor-balance', 'Pay it by', 'draftVendorPaymentReminder(event, v, profile)',
      '<HoldToConfirm label="Mark deposit paid"', '<HoldToConfirm label="Mark paid in full"']) expect(shell).toContain(s);
  });
  it('the bar and its two lines read vendorPaid / vendorBalance and the vendor\'s own date, nothing estimated', () => {
    expect(shell).toContain("import { budgetPaymentPatch, parseVendorCost, paymentAboveWholePlan, vendorBalance, vendorPaid } from '@app/lib/vendorMoney';");
    expect(shell).toContain('const cost = Number(v.cost), paid = vendorPaid(v), bal = vendorBalance(v);');
    expect(shell).toContain("'Deposit paid · ' + money(paid)");
  });
  it('the playbook range sits beside a price you agreed, as an estimate; it is never written into cost', () => {
    expect(shell).toContain('data-vendor-range');
    expect(shell).toContain('The playbook’s range is {txt}');
    expect(shell).not.toMatch(/writeVendor\([^)]*cost: *row\.estimate/);
  });
  it('the day shows the app\'s own ask (draftVendorReconfirm) and opens the same draft sheet', () => {
    expect(shell).toContain('draft = draftVendorReconfirm(event, v, profile)');
    expect(shell).toContain('data-vendor-draft="ask"');
    expect(shell).toContain("openDraft('Ask ' + v.name + ' for their arrival time', draft, null, { vendorId: v.id })");
  });
  it('Status: the paste row names what it does; the ladder, I reached out and Call/Text/Email are the cards\' own', () => {
    expect(shell).toContain('What they said goes on the card');
    expect(shell).toContain('data-vcontactlog');
    expect(shell).toContain('VENDOR_STATUS_LADDER.map(s =>');
  });
});

describe('the ⋯ sheet and the hold to remove (HR12)', () => {
  it('the depth look removes with a HoldToConfirm named for the vendor; the classic tap is unchanged', () => {
    expect(shell).toContain("label={'Hold to remove ' + (v.name || v.category || 'this vendor')}");
    expect(shell).toContain('{!neuMode && <div className="vd-remove">');
    expect(shell).toContain('Remove {v.name || v.category || \'this vendor\'} from this event</button>');
  });
  it('the write is the same one, through patchEvent, so the Undo toast comes with it', () => {
    expect(shell).toContain("patchEvent({ vendors: (event.vendors || []).filter(x => x?.id !== v.id) }, (v.name || v.category || 'Vendor') + ' removed from this event.');");
  });
  it('says the board\'s sentence', () => {
    expect(shell).toContain('Removing comes with Undo for a moment, but their card, notes and payments leave this event — so it’s a hold.');
  });
  it('red is kept for the removal (neu-danger), and only there', () => {
    expect(shell).toContain('className="neu-vc-remove neu-danger"');
    expect(css).toContain('.neu-vc-remove .neu-hold-label{ color:var(--danger); }');
    const red = css.split('\n').filter(l => /var\(--danger|--neu-c-danger|--neu-c-led-danger/.test(l));
    for (const l of red) expect(l).toContain('.neu-vc-remove');
  });
  it('the sheet has the ⋯ key, a scrim and Done; Download the vendor list is the existing export', () => {
    expect(shell).toContain('data-vendor-more');
    expect(shell).toContain('exportVendorsCsv(); setVendorMoreFor(null);');
    expect(shell).toContain('Download the vendor list');
  });
});

describe('the stylesheet obeys the depth look\'s rules', () => {
  it('is imported by neu.css like its siblings', () => {
    expect(read('neu.css')).toContain("@import './neu-hiring-card.css';");
  });
  it('every selector starts with [data-neu] or .neu- ; no :is() ; no colour literals ; no gradients', () => {
    const rules = css.match(/[^{}]+(?=\{)/g) || [];
    for (const sel of rules) {
      if (/^\s*@/.test(sel)) continue;
      for (const part of sel.split(',')) expect(part.trim()).toMatch(/^(\[data-neu\]|\.neu-)/);
    }
    expect(css).not.toMatch(/:is\(/);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\(|\bhsla?\(/);
    expect(css).not.toMatch(/gradient\(/);
  });
});

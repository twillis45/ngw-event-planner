// ─── A PAPER'S FOIL AND FINISH (round 3, 2c; owner-approved invite renders,
// "Round 3: Foil colors and finish", 12/4/2026) ───────────────────────────────
// Each paper offers its gold (Plum: Gold, Taupe: Champagne, Ivory: Antique
// gold), Silver (on Ivory it reads, and is named, Pewter), Rose gold, or Off.
// Labels follow the foil (owner, 12/4/2026): under Silver/Pewter and Rose gold
// the labels, links, focus ring, the Yes button, the outlined buttons and the
// field borders take the foil's color family; the gold looks are unchanged.
// Finish (Flat / Embossed / Debossed) is for papers only; Embossed is today's.
// Stored in event.inviteStyle: '<paper>[:silver|:rose|:flat][:debossed|:unpressed]'.
// Every pairing's numbers are the renders' table, and each is measured here.
import {
  INVITE_PAPERS, parseInviteStyle, invitePaletteFor, formatPaper, paperFoils, inviteStyleLabel,
  contrastRatio, GATE,
} from '../inviteTone';
import { lookFoils, lookFinishes, inviteLooks } from '../inviteLooks';
import { inviteCardModel } from '../inviteCard';

const ev = (inviteStyle) => ({ id: 'e1', name: 'Sample Dinner', type: 'Dinner', date: '2027-03-06', inviteStyle });
const PAPERS = ['plum-suede', 'taupe-suede', 'ivory-paper'];

describe('the foils each paper offers, by the name it goes by there', () => {
  it('gold under its paper’s own name, then Silver (Pewter on Ivory), Rose gold, Off', () => {
    expect(lookFoils('plum-suede').map((f) => f.name)).toEqual(['Gold', 'Silver', 'Rose gold', 'Off']);
    expect(lookFoils('taupe-suede').map((f) => f.name)).toEqual(['Champagne', 'Silver', 'Rose gold', 'Off']);
    expect(lookFoils('ivory-paper').map((f) => f.name)).toEqual(['Antique gold', 'Pewter', 'Rose gold', 'Off']);
  });
  it('each choice keeps the finish she has', () => {
    expect(lookFoils('plum-suede:debossed').map((f) => f.value)).toEqual(
      ['plum-suede:debossed', 'plum-suede:silver:debossed', 'plum-suede:rose:debossed', 'plum-suede:flat:debossed']);
  });
  it('a palette has no foil and no finish', () => {
    expect(lookFoils('cloud-clay')).toEqual([]);
    expect(lookFinishes('cloud-clay')).toEqual([]);
  });
});

describe('the finish: Flat, Embossed (today’s), Debossed', () => {
  it('each choice keeps the foil she has', () => {
    expect(lookFinishes('ivory-paper:rose')).toEqual([
      { value: 'ivory-paper:rose:unpressed', name: 'Flat' },
      { value: 'ivory-paper:rose', name: 'Embossed' },
      { value: 'ivory-paper:rose:debossed', name: 'Debossed' },
    ]);
  });
});

describe('one parser, one formatter', () => {
  it('reads every foil and finish, and writes back what it read', () => {
    const cases = [
      ['plum-suede', { foil: true, metal: 'gold', press: 'embossed' }],
      ['plum-suede:flat', { foil: false, metal: 'gold', press: 'embossed' }],
      ['taupe-suede:silver', { foil: true, metal: 'silver', press: 'embossed' }],
      ['ivory-paper:rose:debossed', { foil: true, metal: 'rose', press: 'debossed' }],
      ['ivory-paper:flat:unpressed', { foil: false, metal: 'gold', press: 'flat' }],
    ];
    for (const [v, want] of cases) {
      const st = parseInviteStyle(v);
      expect(st).toEqual({ kind: 'paper', key: v.split(':')[0], ...want });
      expect(formatPaper(st.key, st.foil, st.metal, st.press)).toBe(v);
    }
  });
  it('an unknown foil or finish is not a paper (today’s engine, never a crash)', () => {
    expect(parseInviteStyle('plum-suede:copper').kind).toBe('legacy');
    expect(parseInviteStyle('plum-suede:debossed:silver').kind).toBe('legacy');
  });
  it('the label names the foil when it is not the paper’s gold', () => {
    expect(inviteStyleLabel('plum-suede')).toBe('Plum suede');
    expect(inviteStyleLabel('ivory-paper:silver')).toBe('Ivory paper · Pewter');
    expect(inviteStyleLabel('taupe-suede:rose:debossed')).toBe('Taupe suede · Rose gold');
  });
  it('the deck still has one card per paper (foil and finish ride on it)', () => {
    // MIGRATED (stocks, 12/10/2026): the heavy ivory stock is not the Ivory paper.
    expect(inviteLooks().filter((l) => /suede|ivory-paper/.test(l.value)).length).toBe(3);
  });
});

// The renders' table, verbatim: labels (and link and ring), the Yes button's
// fill and words, the outline, the field border.
const SPEC = {
  'plum-suede:silver': { label: '#D0D5DD', yes: '#EDEFF2', onYes: '#26292E', outline: '#99A5B5', field: '#8B98AB' },
  'plum-suede:rose': { label: '#ECCEC7', yes: '#F8ECEA', onYes: '#3D221C', outline: '#D69383', field: '#CF8370' },
  'taupe-suede:silver': { label: '#D3D8DF', yes: '#EFF1F4', onYes: '#2E3238', outline: '#9EA9B8', field: '#96A2B3' },
  'taupe-suede:rose': { label: '#EDD1CA', yes: '#F9EEEC', onYes: '#4A2921', outline: '#D89889', field: '#D59180' },
  'ivory-paper:silver': { label: '#505761', yes: '#2D3137', onYes: '#F7F7F9', outline: '#778190', field: '#778190' },
  'ivory-paper:rose': { label: '#804739', yes: '#482821', onYes: '#FCF6F5', outline: '#B56D5B', field: '#B56D5B' },
};

describe('labels follow the foil: the renders’ inks, each measured on its paper', () => {
  for (const [style, s] of Object.entries(SPEC)) {
    it(style, () => {
      const c = invitePaletteFor(ev(style));
      expect(c.hue).toBe(s.label);           // labels, the link, the focus ring
      expect(c.accent).toBe(s.yes);          // the Yes button's fill
      expect(c.onAccent).toBe(s.onYes);      // its words
      expect(c.outline).toBe(s.outline);
      expect(c.field).toBe(s.field);
      expect(contrastRatio(c.hue, c.paper)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.onAccent, c.accent)).toBeGreaterThanOrEqual(GATE.text);
      expect(contrastRatio(c.accent, c.paper)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.outline, c.paper)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(c.field, c.paper)).toBeGreaterThanOrEqual(3);
      // The title is one ink (owner 12/2): the label ink, 4.5:1.
      expect(c.foilInk).toBe(s.label);
    });
  }
  it('the gold looks keep their inks (only the field edge changes, below)', () => {
    for (const p of PAPERS) {
      const gold = invitePaletteFor(ev(p)), deb = invitePaletteFor(ev(`${p}:debossed`));
      expect(gold.hue).toBe(gold.foilInk);
      expect(gold.accent).toBe(gold.foilInk);
      expect(gold.outline).toBe(gold.foilInk);
      expect({ ...deb, press: 'embossed' }).toEqual(gold);
    }
  });
});

// WCAG 1.4.11 (coordinator ruling, 12/4/2026): a form field's edge and an
// outlined button under 3:1 is a failure on a page guests use. One source,
// paperPalette, sets both for every paper under every foil (and foil off);
// this sweep failed first on gold, whose field edge was a translucent
// rgba(196,178,148,.6) at 1.43–1.83:1 in the renders.
describe('every paper, every foil: the field edge and the outlines clear 3:1', () => {
  for (const p of PAPERS) {
    for (const f of ['', ':silver', ':rose', ':flat']) {
      it(`${p}${f}`, () => {
        const c = invitePaletteFor(ev(`${p}${f}`));
        expect(contrastRatio(c.field, c.paper)).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(c.outline, c.paper)).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

// Silver and Rose gold rules wear a gradient derived from the paper's gold
// (coordinator, 12/4/2026: "derive the stops, gate every stop"): the same six
// positions, each stop at its gold stop's lightness moved by the metal's
// measured mean, in the metal's hue. Taupe has no gold gradient, so its stops
// come from the other suede's. Every stop is gated against its paper: 3.3 on
// suede, 3.0 on Ivory (large text), as the renders gate foil.
describe('the derived metal gradients: every stop clears its paper’s gate', () => {
  for (const p of PAPERS) {
    for (const m of ['silver', 'rose']) {
      it(`${p}:${m}`, () => {
        const c = invitePaletteFor(ev(`${p}:${m}`));
        const stops = (c.foilGradient.match(/#[0-9A-F]{6} \d+%/gi) || []).map((x) => x.split(' '));
        expect(stops.map((x) => x[1])).toEqual(['0%', '22%', '40%', '55%', '78%', '100%']);
        const gate = p === 'ivory-paper' ? 3.0 : 3.3;
        for (const [hex] of stops) expect(contrastRatio(hex, c.paper)).toBeGreaterThanOrEqual(gate);
      });
    }
  }
});

describe('every paper offers every foil (all nine pairings pass in the renders)', () => {
  it('paperFoils lists gold, silver and rose on each', () => {
    for (const p of INVITE_PAPERS) expect(paperFoils(p.key).map((f) => f.metal)).toEqual(['gold', 'silver', 'rose']);
  });
});

describe('the email’s picture wears the chosen foil’s one ink', () => {
  it('Rose gold on Ivory draws its name and labels in the rose label ink', () => {
    const m = inviteCardModel(ev('ivory-paper:rose'));
    expect(m.colors.name).toBe('#804739');
    expect(m.colors.hue).toBe('#804739');
    expect(m.colors.flat).toBe(true);
  });
});

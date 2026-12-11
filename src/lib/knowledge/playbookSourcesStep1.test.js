// Step 1 of the birthday age-band and Couples Trip playbook work (12/10/2026):
// every new source id resolves through the registry union and carries a
// url, an organization or publisher, the date read, and a claim. Playbooks
// cite these ids later; no playbook value changes here.
import { resolveGroundingSource } from './groundingSources';

export const STEP1_IDS = {
  'Timing': [
    'pbs-party-timeline-2018',
    'evite-kids-checklist',
    'evite-1st-birthday',
    'pampers-1st-birthday-2026',
    'peerspace-sweet16-2021',
    'thebash-sweet16',
    'greenlight-sweet16-2024',
    'vistaprint-bday-guide-2026',
    'paperlesspost-surprise-2025',
    'punchbowl-surprise',
    'avantstay-anniversary-2026',
    'google-flights-2026',
    'expedia-airhacks-2026',
    'kayak-flights-2026',
    'kayak-hotels-2026',
    'cruisecritic-how-to-book-2026',
    'cruisecritic-by-destination-2026',
    'statedept-passport-processing-2026',
    'cbp-global-entry-2026',
  ],
  'Destination / travel': [
    'statedept-passport-validity-2026',
    'statedept-europe-2025',
    'etias-eu-faq',
    'statedept-age65',
    'tsa-acceptable-id',
    'acog-travel-pregnancy',
    'cdc-pregnant-travelers',
    'cdc-older-adults',
    'usnews-cruise-vs-ai-2024',
  ],
  'Incident / guest safety': [
    'aap-choking-2026',
    'rutledge-21st-2008',
    'statedept-step',
    'usagov-advisory-step',
  ],
  'Childcare': [
    'cpsc-water-watcher-2017',
    'aap-teen-parties-2024',
    'monstermg-kids-party-2025',
  ],
  'Dietary / allergy': [
    'eatright-allergy-party-2024',
  ],
  'Legal / COI': [
    'niaaa-social-host-2019',
    'wa-lcb-hosting-parties',
  ],
  'Accessibility': [
    'imprint-older-bday-2026',
    'bfhd-hearing-2024',
    'tsa-cares-passenger-support',
    'dot-wheelchair-assistance',
    'cr-cruise-accessibility-2026',
  ],
  'Quantity': [
    'aap-playful-party-2022',
    'emilypost-kids-party',
    'vistaprint-bday-bar-2026',
    'thebash-sweet16-bar-2026',
  ],
  'Cost': [
    'theknot-honeymoon-2026',
    'cnbc-honeymoon-cost-2026',
    'zola-honeymoon-2026',
    'cr-cruise-2026',
  ],
  'Budget authority': [
    'tui-couples-2026',
    'vacasa-couples',
    'smartertravel-companion-2017',
  ],
  'Human / relational': [
    'afar-anniversary-2026',
    'aaa-via-romantic-2026',
    'hallmark-surprise-2023',
    'cntraveler-surprise-2020',
  ],
  'Booking / vendor collapse': [
    'dot-refunds-24h',
    'naic-travel-insurance-2026',
    'nerdwallet-cfar-2026',
    'nerdwallet-travel-insurance-2026',
    'squaremouth-preex-2026',
    'smartertravel-preex-2019',
    'cdc-yellowbook-insurance-2026',
    'tpg-surprise-2021',
  ],
};

const DATE_READ = '2026-12-10';
const all = Object.entries(STEP1_IDS).flatMap(([axis, list]) => list.map((id) => [axis, id]));

describe('playbook sources, step 1 (12/10/2026)', () => {
  it('registers 66 new ids', () => {
    expect(all).toHaveLength(66);
    expect(new Set(all.map(([, id]) => id)).size).toBe(66);
  });

  it.each(all)('%s: %s resolves with url, org/publisher, date read and claim', (axis, id) => {
    const s = resolveGroundingSource(id);
    expect(s).not.toBeNull();
    expect(s.axis).toBe(axis);
    expect(s.url).toMatch(/^https?:\/\//);
    expect(String(s.org || s.publisher || '').length).toBeGreaterThan(5);
    expect(s.fetched).toBe(DATE_READ);
    expect(String(s.claim || '').length).toBeGreaterThan(40);
    expect(['independent', 'government', 'trade_association', 'commercial_practitioner']).toContain(s.sourceClass);
  });

  it('commercial sources carry the interest disclosure', () => {
    for (const [, id] of all) {
      const s = resolveGroundingSource(id);
      if (s.sourceClass === 'commercial_practitioner') {
        expect(s.limitations).toContain('commercial_interest_disclosed');
      }
    }
  });

  it('quantity entries are unassigned, not owned by a made-up steward', () => {
    for (const id of STEP1_IDS['Quantity']) {
      expect(resolveGroundingSource(id).steward).toBe('unassigned');
    }
  });

  it('the two corrected claims no longer say what the pages do not', () => {
    expect(resolveGroundingSource('sweetery-cake').claim).not.toMatch(/2–3 weeks|holiday season/);
    expect(resolveGroundingSource('paperlesspost-invites').claim).not.toMatch(/milestone birthdays/);
  });
});

// A trip abroad is asked the abroad steps; a trip at home is not (owner, 12/11/2026: "make sure playbook include whatever we need for international travel").
import { playbookChecklist, eventIsAbroad } from '../index';

const base = { id: 'e1', type: 'Group Trip', date: '2027-01-15', guestCount: 2, isDestination: true, travelMode: 'fly' };
const abroad = (ev) => playbookChecklist(ev, '2026-12-11').map((r) => r.id.replace(/^pbt-e1-/, '')).filter((i) => i.startsWith('intl_t_'));

describe('abroad steps', () => {
  test('a country on the event asks them; none at home', () => {
    expect(eventIsAbroad({ venueCountry: 'Mexico' })).toBe(true);
    expect(eventIsAbroad({ venueCountry: 'United States' })).toBe(false);
    expect(eventIsAbroad({ venueCity: 'Napa', venueState: 'CA' })).toBe(false);
    expect(abroad({ ...base, venueCity: 'Napa', venueState: 'CA' })).toEqual([]);
    expect(abroad({ ...base, venueCountry: 'France' })).toEqual(expect.arrayContaining(['intl_t_entry', 'intl_t_passport', 'intl_t_budget', 'intl_t_insurance', 'intl_t_health', 'intl_t_ground', 'intl_t_cards', 'intl_t_phone', 'intl_t_step', 'intl_t_copies', 'intl_t_customs']));
  });
  test('the Mexico entry step is Mexico only; the airport ride is dropped for a drive', () => {
    expect(abroad({ ...base, venueCountry: 'Mexico' })).toContain('intl_t_mexico');
    expect(abroad({ ...base, venueCountry: 'France' })).not.toContain('intl_t_mexico');
    expect(abroad({ ...base, venueCountry: 'Mexico', travelMode: 'drive' })).not.toContain('intl_t_ground');
  });
});

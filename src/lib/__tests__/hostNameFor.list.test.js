// ─── A HOST LINE KEPT AS A LIST IS FILTERED ENTRY BY ENTRY (nye25 root H) ────
// The server's copy is backend/tests/test_the_public_payloads_never_carry_an_address.py
// (test_a_list_of_hosts_is_filtered_entry_by_entry): same rows, same answers.
import { hostNameFor } from '../hostNameFor';

const ADDR = 'host.person@example.com';
const OTHER = 'rsvp.desk@example.org';

describe('hostNameFor, a list of hosts', () => {
  test('an address in the list is dropped, the names are joined', () => {
    expect(hostNameFor({ hostNames: [ADDR, 'Dana', 'Lee'] })).toBe('Dana & Lee');
  });
  test('a list of only addresses is no name, never the addresses', () => {
    expect(hostNameFor({ hostNames: [ADDR, OTHER] })).toBe('');
    expect(hostNameFor({ hostNames: [] })).toBe('');
  });
  test('the next source answers when the list is only addresses', () => {
    expect(hostNameFor({ hostNames: [ADDR] }, { name: 'Dana Whitfield' })).toBe('Dana Whitfield');
    expect(hostNameFor({ hostName: ADDR, hostNames: ['Dana'] })).toBe('Dana');
  });
});

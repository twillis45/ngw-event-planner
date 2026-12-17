// ─── A HOST IS NEVER NAMED BY AN EMAIL ADDRESS (nye25 root H; #134, #142, #143) ─
// The walkthrough saw the host's address stand in for the host's name: the
// vendor text read "Hi Demo Rideshare, it's <address>", the guest page "Hosted
// by <address>", the vendor page's button "Send to <address>". An address is
// not a name: the one reader (lib/hostNameFor) skips it and takes the next
// source, and says nothing when no source is a name. Never invents a name.
import { hostNameFor, monogramFor } from '../hostNameFor';
import * as vendorDetailsMessage from '../vendorDetailsMessage';

const { buildVendorDetailsMessage } = vendorDetailsMessage;
const ADDR = 'host.person@example.com';

describe('hostNameFor skips an address and takes the next real name', () => {
  test('the event line is an address: the profile name is the host', () => {
    expect(hostNameFor({ hostName: ADDR }, { name: 'Dana Whitfield' })).toBe('Dana Whitfield');
  });
  test('the first source is an address: the next source on the event wins', () => {
    expect(hostNameFor({ hostName: ADDR, host: 'Wanda Mundy' })).toBe('Wanda Mundy');
  });
  test('every source is an address: nothing, never the address', () => {
    expect(hostNameFor({ hostName: ADDR, hostNames: ADDR }, { name: ADDR })).toBe('');
  });
  test('control: a real name, and two names, are kept', () => {
    expect(hostNameFor({ hostName: 'Dana & Lee' }, { name: ADDR })).toBe('Dana & Lee');
  });
  test('the monogram is not the address’s first letter', () => {
    expect(monogramFor({ hostName: ADDR, name: 'Rosa’s Party' })).toBe('R');
  });
});

describe('one reader of the host’s name, not two', () => {
  test('vendorDetailsMessage no longer keeps its own copy (hostSignName)', () => {
    expect(vendorDetailsMessage.hostSignName).toBeUndefined();
  });
  test('the text signs with the host line the invite uses, `host` included', () => {
    const { body } = buildVendorDetailsMessage({ vendor: { name: 'Demo Rideshare' }, event: { name: 'Picnic', host: 'Wanda Mundy' }, link: '' });
    expect(body.startsWith('Hi Demo Rideshare, it’s Wanda Mundy.')).toBe(true);
  });
  test('an address on the profile is not "it’s <address>" (#142)', () => {
    const { body } = buildVendorDetailsMessage({ vendor: { name: 'Demo Rideshare' }, event: { name: 'Picnic' }, profile: { name: ADDR }, link: '' });
    expect(body).not.toContain('@');
    expect(body.startsWith('Hi Demo Rideshare!')).toBe(true);
  });
});

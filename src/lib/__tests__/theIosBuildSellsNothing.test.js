// The iOS app is built with NATIVE_PASS_MODE 'none' (src/lib/nativeBuild.js):
// no price, no checkout, and the pass stays locked even when the event says it
// was bought. The web build keeps every one of those.
const trip = { id: 'cust-1', type: 'Birthday', passRequired: true, passReasons: ['destination'], passPurchased: true };

const load = (ios) => {
  let lib;
  if (ios) globalThis.__NGW_IOS_APP__ = true;
  jest.isolateModules(() => {
    lib = { gate: require('../passGate'), stripe: require('../stripeApi'), dir: require('../sectionDirectory'), policy: require('../policyLinks'), build: require('../nativeBuild') };
  });
  delete globalThis.__NGW_IOS_APP__;
  return lib;
};
const env = { ...process.env };
beforeAll(() => { process.env.REACT_APP_API_BASE_URL = 'https://api.example.test'; process.env.REACT_APP_BILLING_LIVE = '1'; });
afterAll(() => { process.env = env; });

const passRows = (dir) => JSON.stringify(dir.sectionGroups({ event: trip })).includes('One-Event Pass');

test('web: unchanged', () => {
  const { gate, dir, policy, build } = load(false);
  expect(build.NATIVE_PASS_MODE).toBe('web');
  expect(gate.passHeld(trip).held).toBe(true);
  expect(gate.destinationLocked(trip)).toBe(false);
  expect(gate.creationDisclosure(trip)).toMatch(/\$39/);
  expect(passRows(dir)).toBe(true);
  expect(policy.publishedPolicies(undefined, 'https://app.example.test/').map((p) => p.key)).toContain('refunds');
});

test('iOS: locked, unpriced, and no checkout is ever asked for', async () => {
  const fetch = jest.fn();
  global.fetch = fetch;
  const { gate, stripe, dir, policy, build } = load(true);
  expect(build.NATIVE_PASS_MODE).toBe('none');
  expect(gate.passHeld(trip).held).toBe(false);
  expect(gate.destinationLocked(trip)).toBe(true);
  expect(gate.briefAllowed(trip, 'v1').allowed).toBe(false);
  expect(gate.briefAllowed({ id: 'cust-2' }, 'v1').allowed).toBe(true);
  expect(gate.passStatus(trip)).toBe(null);
  expect(gate.creationDisclosure(trip)).toBe(null);
  expect(passRows(dir)).toBe(false);
  expect(policy.publishedPolicies(undefined, 'https://app.example.test/').map((p) => p.key)).not.toContain('refunds');
  await expect(stripe.createPassSession({ eventId: 'cust-1' })).rejects.toThrow('Not included in this app.');
  await expect(stripe.createSubscriptionSession({ plan: 'pro' })).rejects.toThrow('Not included in this app.');
  await expect(stripe.createCheckoutSession({ amountCents: 1 })).rejects.toThrow('Not included in this app.');
  expect(fetch).not.toHaveBeenCalled();
});

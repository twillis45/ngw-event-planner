// When a fare search does not come back, the app says why in words; it never shows only "offline or down" (owner 12/13/2026:
// "didn't bring back results. if error the app should say"). And test-mode fares are said to be test fares.
import { normalizeFareResponse, whyNotReached, fareModeNote } from '../fareLookup';

test('an unreachable answer keeps the reason the service gave', () => {
  expect(normalizeFareResponse({ status: 'unreachable', reason: 'http_403:authentication_error:insufficient_permissions' }))
    .toMatchObject({ status: 'unreachable', reason: 'http_403:authentication_error:insufficient_permissions', offers: [] });
  expect(normalizeFareResponse({ status: 'unreachable' })).toMatchObject({ status: 'unreachable', reason: '' });
  expect(normalizeFareResponse(null)).toMatchObject({ status: 'unreachable', reason: '' });
});
test('each known reason is said in plain words and none leaks a code or a key', () => {
  expect(whyNotReached('http_403:authentication_error:insufficient_permissions')).toMatch(/refused|permission/i);
  expect(whyNotReached('http_429')).toMatch(/too many|wait/i);
  expect(whyNotReached('http_503')).toMatch(/n.t set up/i);
  expect(whyNotReached('http_422')).toMatch(/route|dates/i);
  expect(whyNotReached('network')).toMatch(/connection/i);
  expect(whyNotReached('TimeoutException')).toMatch(/did not answer|didn.t answer/i);
  expect(whyNotReached('')).toMatch(/didn.t say why|did not say why/i);
  for (const r of ['http_403:x:y', 'http_500', 'network', 'Whatever']) expect(whyNotReached(r)).not.toMatch(/http_|duffel_|_test_|_live_/i);
});
test('a signed-out search says to sign in, not that access is set up wrongly', () => {
  expect(whyNotReached('signed_out')).toBe('Sign in to find fares');        // OUR gate said 401
  expect(whyNotReached('http_401:authentication_error:access_token_not_found')).toMatch(/set up wrongly/i);   // Duffel's 401, relayed: our key, not the host
  expect(whyNotReached('http_401:authentication_error:access_token_not_found')).not.toMatch(/sign in/i);
  expect(whyNotReached('http_403')).not.toMatch(/sign in/i);
});
test('test mode is said; live and unknown say nothing', () => {
  expect(fareModeNote('test')).toMatch(/test/i);
  expect(fareModeNote('test')).toMatch(/not real|made-up|sandbox/i);
  expect(fareModeNote('live')).toBe('');
  expect(fareModeNote('')).toBe('');
  expect(fareModeNote(undefined)).toBe('');
});

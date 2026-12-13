// ─── WHERE THE APP ASKS FOR FARES, AND WHAT IT SENDS (owner 12/13/2026) ───
import { fareEndpoints, fareRequestBody } from '../fareLookup';

test('an explicit address wins; its status address is the sibling', () => {
  expect(fareEndpoints('https://x.example/api/fares/search', 'https://api.example')).toEqual({ search: 'https://x.example/api/fares/search', status: 'https://x.example/api/fares/status' });
});
test('otherwise the backend the app already talks to is used', () => {
  expect(fareEndpoints('', 'https://api.example/')).toEqual({ search: 'https://api.example/api/fares/search', status: 'https://api.example/api/fares/status' });
});
test('no address and no backend, or the e2e fake host: no service', () => {
  expect(fareEndpoints('', '')).toBeNull();
  expect(fareEndpoints(undefined, undefined)).toBeNull();
  expect(fareEndpoints('', 'https://e2e-mock.invalid')).toBeNull();
  expect(fareEndpoints('javascript:alert(1)', '')).toBeNull();
});
test('the backend is sent origin, destination and dates, and nothing personal', () => {
  const b = fareRequestBody({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: '2027-03-18', travelers: 2 });
  expect(b).toEqual({ origin: 'IAD', destination: 'CUN', depart: '2027-03-13', back: '2027-03-18' });
  expect(fareRequestBody({ from: 'IAD', to: 'CUN', depart: '2027-03-13', back: null })).toEqual({ origin: 'IAD', destination: 'CUN', depart: '2027-03-13', back: null });
});

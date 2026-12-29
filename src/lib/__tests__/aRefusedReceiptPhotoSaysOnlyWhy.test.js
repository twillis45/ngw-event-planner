// A 403 refuses the receipt too, so "the receipt will save without the photo" would be false (audit 12/19, BG1 review).
jest.mock('../apiAuth', () => ({ authHeaders: async () => ({}) }));
const OLD = process.env.REACT_APP_API_BASE_URL;
afterAll(() => { process.env.REACT_APP_API_BASE_URL = OLD; });

const refuse = async (status) => {
  process.env.REACT_APP_API_BASE_URL = 'https://api.example.com';
  jest.resetModules();
  global.fetch = async () => ({ ok: false, status, json: async () => ({ detail: 'The host keeps receipts and payments for themselves on this plan.' }) });
  const { keepReceiptPhoto } = require('../receiptPhotoKeep');
  return keepReceiptPhoto('e1', new Uint8Array(1)).catch((e) => e.message);
};

test('a 403 says why and nothing more; another failure still gives the way on', async () => {
  expect(await refuse(403)).toBe('The host keeps receipts and payments for themselves on this plan.');
  expect(await refuse(500)).toContain('The receipt will save without the photo.');
});

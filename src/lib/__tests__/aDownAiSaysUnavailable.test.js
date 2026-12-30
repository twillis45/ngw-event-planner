// The AI service failed and the app said "please try again" (owner 12/30/2026: the cause was an account with no
// credits, which no retry fixes). Every failure of the service says it is unavailable; what the host can act on
// (sign in, slow down, today's limit, a file that cannot be read) keeps its own words.
jest.resetModules();
process.env.REACT_APP_API_BASE_URL = 'https://e2e-mock.invalid';
jest.doMock('../apiAuth', () => ({ authHeaders: async () => ({}), getPlannerToken: () => null }));
const ai = require('../aiProxy');

const DOWN = 'AI is unavailable right now.';
const calls = {
  feature: () => ai.callAiFeature(ai.AI_FEATURES[0], 'hi'),
  reply: () => ai.parseVendorReply('we will be there at 2'),
  contract: () => ai.extractDocumentAI({ documentUrl: 'https://example.com/a.pdf' }),
};
const answer = (status, body = null) => { global.fetch = async () => ({ ok: status < 300, status, json: async () => { if (body == null) throw new Error('no body'); return body; } }); };

describe.each(Object.keys(calls))('%s', (k) => {
  test.each([500, 502, 503, 504])('%i says unavailable', async (status) => {
    answer(status, { detail: 'AI service error — please try again' });
    await expect(calls[k]()).rejects.toThrow(new RegExp(`^${DOWN.replace('.', '\\.')}$`));
  });
  test('no network and an empty answer say the same', async () => {
    global.fetch = async () => { throw new TypeError('Failed to fetch'); };
    await expect(calls[k]()).rejects.toThrow(DOWN);
    answer(200, { ok: false });
    await expect(calls[k]()).rejects.toThrow(DOWN);
  });
  test('sign in, slow down and the daily limit keep their own words', async () => {
    answer(401); await expect(calls[k]()).rejects.toThrow('Please sign in to use AI features.');
    answer(429, { detail: 'Rate limit exceeded — try again shortly' }); await expect(calls[k]()).rejects.toThrow('going a bit fast');
    answer(429, { detail: 'You\'ve used today\'s AI help. It resets tomorrow.' });
    await expect(calls[k]()).rejects.toThrow('You\'ve used today\'s AI help. It resets tomorrow.');
  });
});

test('a file the server refuses is not called an outage', async () => {
  answer(400, { detail: 'That link is not a supported document type.' });
  await expect(calls.contract()).rejects.toThrow('The AI couldn’t read that file. Try attaching a PDF or a photo of it.');
});

test('a receipt reader that fails with no words of its own does not blame the photo', async () => {
  answer(500);
  await expect(ai.parseReceiptPhoto({ base64: 'AAAA' })).rejects.toThrow(`${DOWN} You can still type the total.`);
});

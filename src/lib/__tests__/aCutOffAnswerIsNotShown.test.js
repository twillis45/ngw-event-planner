// NT4: a model turn that stopped before it finished is never shown as the answer,
// on either transport. The host gets the existing "unavailable" state (the throw).
import { TextDecoder as NodeTextDecoder, TextEncoder as NodeTextEncoder } from 'util';
import { runOrchestration } from '../orchestrator';
import { orchestratorTransport, orchestratorStreamTransport, OrchestratorUnavailable } from '../orchestratorClient';

if (typeof global.TextDecoder === 'undefined') global.TextDecoder = NodeTextDecoder;
if (typeof global.TextEncoder === 'undefined') global.TextEncoder = NodeTextEncoder;

const CUT = ['max_tokens', 'model_context_window_exceeded', 'refusal'];
const TEXT = [{ type: 'text', text: 'You should start by' }];
const sse = (stop) => [
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: TEXT[0].text } },
  { type: 'content_block_stop', index: 0 },
  ...(stop ? [{ type: 'message_delta', delta: { stop_reason: stop } }] : []),
].map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');

const buffered = (stop) => orchestratorTransport({
  base: 'http://x', fetchImpl: async () => ({ ok: true, json: async () => ({ content: TEXT, stop_reason: stop }) }),
});
// A live reader, and the no-reader fallback: both are streamed paths.
const streamed = (stop) => orchestratorStreamTransport({
  base: 'http://x',
  fetchImpl: async () => {
    let sent = false;
    return { ok: true, body: { getReader: () => ({ read: async () => {
      if (sent) return { done: true };
      sent = true;
      return { done: false, value: new TextEncoder().encode(sse(stop)) };
    } }) } };
  },
});
const whole = (stop) => orchestratorStreamTransport({ base: 'http://x', fetchImpl: async () => ({ ok: true, text: async () => sse(stop) }) });

const ask = (transport) => runOrchestration({ question: 'what first?', ctx: { event: { id: 'e', type: 'Birthday' } }, transport });
const PATHS = { buffered, streamed, 'streamed without a reader': whole };

describe.each(Object.entries(PATHS))('%s', (_name, path) => {
  test.each(CUT)('a turn stopped by %s is refused', async (stop) => {
    await expect(ask(path(stop))).rejects.toThrow(OrchestratorUnavailable);
  });
  test('a finished turn is unchanged', async () => {
    expect((await ask(path('end_turn'))).answer).toBe(TEXT[0].text);
  });
});

test.each([['streamed', streamed], ['streamed without a reader', whole]])(
  '%s: a stream that ends before saying why it stopped is refused', async (_name, path) => {
    await expect(ask(path(null))).rejects.toThrow(OrchestratorUnavailable);
  });

test('a cut-off tool request runs no tool and asks no further turn', async () => {
  let turns = 0;
  const transport = async () => {
    turns += 1;
    return { stop_reason: 'max_tokens', content: [{ type: 'tool_use', id: 't', name: 'get_money', input: {} }] };
  };
  await expect(ask(transport)).rejects.toThrow(OrchestratorUnavailable);
  expect(turns).toBe(1);
});

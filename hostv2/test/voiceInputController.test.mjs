// The mic controller (src/lib/voiceInput.js): double tap, instant-end give-up, restart while wanted, no silent failure.
// Red-proofed: remove the `if (want) return false` guard, or the fastEnds give-up, and a case below fails.
import { describe, it, expect, beforeEach } from 'vitest';
import { createVoice, voiceProblem, UNSUPPORTED } from '../../src/lib/voiceInput.js';

let recs; let mode;
beforeEach(() => {
  recs = []; mode = 'ok';
  globalThis.window = globalThis;
  class Fake { constructor() { recs.push(this); } start() { this.started = true; if (mode === 'instant') setTimeout(() => this.onend && this.onend(), 0); }
    stop() { this.stopped = true; this.onend && this.onend(); } }
  globalThis.SpeechRecognition = Fake;
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

describe('voice controller', () => {
  it('a second start while wanted builds nothing', () => {
    const v = createVoice({}); expect(v.start()).toBe(true); expect(v.start()).toBe(false);
    expect(recs.filter((r) => r.started).length).toBe(1);
  });
  it('an engine that ends instantly is reported as no-start, not restarted 40 times', async () => {
    mode = 'instant'; const seen = [];
    const v = createVoice({ onProblem: (c) => seen.push(c) }); v.start(); await wait(60);
    expect(seen).toContain('no-start'); expect(recs.length).toBeLessThanOrEqual(4); expect(v.isWanted()).toBe(false);
  });
  it('stopping with nothing heard says no-speech; unsupported says so', () => {
    const seen = []; const v = createVoice({ onProblem: (c) => seen.push(c) }); v.start(); v.stop();
    expect(seen).toEqual(['no-speech']);
    delete globalThis.SpeechRecognition; delete globalThis.webkitSpeechRecognition;
    const w = createVoice({ onProblem: (c) => seen.push(c) }); expect(w.start()).toBe(false); expect(seen).toContain('unsupported');
  });
  it('service-not-allowed is not called "blocked"; not-allowed says how to unblock', () => {
    expect(voiceProblem('service-not-allowed')).toBe(UNSUPPORTED);
    expect(voiceProblem('not-allowed')).toMatch(/blocked.*Site settings/i);
  });
});

// ─── A KEY PRESS IS A THUNK, NOT A TICK (owner, 12/12/2026 11:01 AM) ─────────
// "I don't like the tick of the click. It needs less treble and less staccato,
// more of a thick thunk." The first click was 18 ms of noise through a 2.6 kHz
// band-pass: all treble, over almost before it began. The click is now a low
// body (a sine that falls in pitch) plus a short, dark thump of noise.
//
// The sound is measured here through a stub AudioContext that records every
// node keyClick builds, so the test reads the real parameters rather than a
// description of them.
import { describe, it, expect, beforeEach, vi } from 'vitest';

let nodes;
function makeParam(v = 0) {
  const p = { value: v, ramps: [] };
  p.setValueAtTime = (x, t) => { p.value = x; p.ramps.push([x, t]); return p; };
  p.linearRampToValueAtTime = (x, t) => { p.ramps.push([x, t]); return p; };
  p.exponentialRampToValueAtTime = (x, t) => { p.ramps.push([x, t]); return p; };
  p.setTargetAtTime = (x, t) => { p.ramps.push([x, t]); return p; };
  return p;
}
class FakeAC {
  constructor() { this.sampleRate = 44100; this.state = 'running'; this.currentTime = 0; this.destination = {}; }
  createBuffer(_c, n) { const b = { length: n, data: new Float32Array(n), getChannelData() { return b.data; } }; nodes.buffers.push(b); return b; }
  createBufferSource() { const n = { connect: (x) => x, start: vi.fn(), stop: vi.fn() }; nodes.sources.push(n); return n; }
  createBiquadFilter() { const n = { type: 'lowpass', frequency: makeParam(350), Q: makeParam(1), connect: (x) => x }; nodes.filters.push(n); return n; }
  createGain() { const n = { gain: makeParam(1), connect: (x) => x }; nodes.gains.push(n); return n; }
  createOscillator() { const n = { type: 'sine', frequency: makeParam(440), connect: (x) => x, start: vi.fn(), stop: vi.fn() }; nodes.oscs.push(n); return n; }
}

async function press() {
  nodes = { buffers: [], sources: [], filters: [], gains: [], oscs: [] };
  vi.resetModules();
  vi.stubGlobal('window', { AudioContext: FakeAC, matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem() {} });
  const { keyClick } = await import('../src/neuPress.js');
  keyClick();
  return nodes;
}

describe('a key press is a thunk, not a tick', () => {
  beforeEach(() => { vi.unstubAllGlobals(); });

  it('has a low body: a sine that starts under 250 Hz and falls', async () => {
    const n = await press();
    expect(n.oscs.length).toBeGreaterThan(0);
    const o = n.oscs[0];
    expect(o.type).toBe('sine');
    const start = o.frequency.ramps[0] ? o.frequency.ramps[0][0] : o.frequency.value;
    const end = o.frequency.ramps[o.frequency.ramps.length - 1][0];
    expect(start).toBeLessThanOrEqual(250);
    expect(end).toBeLessThan(start);
  });

  it('has no treble: every filter sits at or under 1 kHz', async () => {
    const n = await press();
    expect(n.filters.length).toBeGreaterThan(0);
    for (const f of n.filters) {
      expect(f.type === 'highpass' || f.type === 'bandpass').toBe(false);
      expect(f.frequency.value).toBeLessThanOrEqual(1000);
    }
  });

  it('is not staccato: the body rings for at least 70 ms', async () => {
    const n = await press();
    const stops = n.oscs.map((o) => o.stop.mock.calls[0]?.[0] ?? 0);
    expect(Math.max(...stops)).toBeGreaterThanOrEqual(0.07);
  });

  it('does not start with a hard edge: its gain ramps up rather than jumping', async () => {
    const n = await press();
    const body = n.gains.find((g) => g.gain.ramps.length >= 2);
    expect(body).toBeTruthy();
    expect(body.gain.ramps[0][0]).toBeLessThan(0.01);
  });
});

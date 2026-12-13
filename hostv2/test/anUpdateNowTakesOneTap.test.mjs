// ─── "UPDATE NOW" TAKES ONE TAP (owner, 12/12/2026) ──────────────────────────
// "Sometimes the update-ready message takes several Update nows to clear." The
// button only reloaded the page, and a reload does not hand control to a worker
// that is waiting (the worker has no skipWaiting by design): measured in Chromium
// with the real worker, four reloads in a row left the new worker waiting. The
// tap now asks the waiting worker to take over, and reloads when it has (or
// after a short wait, so a stuck worker never strands the button).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { applyWaitingUpdate } from '../src/offline/register.js';
import { SW_TEMPLATE } from '../src/offline/swTemplate.js';
import fs from 'node:fs';
import path from 'node:path';

function fakeSW({ waiting }) {
  const listeners = {};
  const sw = {
    getRegistration: vi.fn(async () => ({ waiting })),
    addEventListener: vi.fn((t, f) => { listeners[t] = f; }),
    removeEventListener: vi.fn(),
    fire: (t) => listeners[t] && listeners[t](),
  };
  return sw;
}

describe('the Update now tap', () => {
  let reload;
  beforeEach(() => { reload = vi.fn(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('asks the waiting worker to take over, and reloads only once it has', async () => {
    const waiting = { postMessage: vi.fn() };
    const sw = fakeSW({ waiting });
    vi.stubGlobal('navigator', { serviceWorker: sw });
    const r = await applyWaitingUpdate({ reload });
    expect(r).toBe('activating');
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'ngw-skip-waiting' });
    expect(reload).not.toHaveBeenCalled();
    sw.fire('controllerchange');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads anyway after a short wait, so a stuck worker never strands the button, and only once', async () => {
    const sw = fakeSW({ waiting: { postMessage: vi.fn() } });
    vi.stubGlobal('navigator', { serviceWorker: sw });
    await applyWaitingUpdate({ reload, timeoutMs: 3000 });
    vi.advanceTimersByTime(3000);
    expect(reload).toHaveBeenCalledTimes(1);
    sw.fire('controllerchange');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('with nothing waiting it just reloads', async () => {
    vi.stubGlobal('navigator', { serviceWorker: fakeSW({ waiting: null }) });
    expect(await applyWaitingUpdate({ reload })).toBe('reloaded');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('with no service worker support it just reloads', async () => {
    vi.stubGlobal('navigator', {});
    expect(await applyWaitingUpdate({ reload })).toBe('reloaded');
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('the worker', () => {
  it('takes over only when asked, never on its own', () => {
    expect(SW_TEMPLATE).toMatch(/type !== 'ngw-skip-waiting'|type === 'ngw-skip-waiting'/);
    expect(SW_TEMPLATE).toContain('self.skipWaiting()');
    // skipWaiting appears once, inside the message handler, not in install.
    const install = SW_TEMPLATE.slice(SW_TEMPLATE.indexOf("addEventListener('install'"), SW_TEMPLATE.indexOf("addEventListener('activate'"));
    expect(install).not.toContain('skipWaiting()');
    expect(SW_TEMPLATE.match(/self\.skipWaiting\(\)/g)).toHaveLength(1);
  });
});

describe('the button', () => {
  it('the depth look’s Update now calls it, not a bare reload', () => {
    const SHELL = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    const i = SHELL.indexOf('neu-upd-go');
    const tag = SHELL.slice(SHELL.lastIndexOf('<button', i), SHELL.indexOf('Update now', i));
    expect(tag).toContain('applyWaitingUpdate');
    expect(tag).not.toContain('location.reload');
  });
});

// A localStorage stand-in that throws QuotaExceededError once the bytes it
// holds (keys + values) would pass `cap`. Shared by the quota tests.
export function installQuotaStorage(cap) {
  const m = new Map();
  const used = () => { let n = 0; m.forEach((v, k) => { n += k.length + v.length; }); return n; };
  const stub = {
    get length() { return m.size; },
    key: (i) => Array.from(m.keys())[i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
    setItem: (k, v) => {
      const next = used() - (m.has(k) ? k.length + m.get(k).length : 0) + k.length + String(v).length;
      if (next > cap) {
        const e = new Error('The quota has been exceeded.');
        e.name = 'QuotaExceededError';
        throw e;
      }
      m.set(k, String(v));
    },
  };
  Object.defineProperty(window, 'localStorage', { value: stub, configurable: true });
  return { stub, used };
}

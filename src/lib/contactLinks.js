// contactLinks — how to reach a business the plan names (owner 12/13/2026). PURE.
// Only what the host stored on the record (website, phone, day-of phone, email), never looked up or guessed. A website
// becomes a link only if it is http(s) (or a bare domain, which gets https): javascript: and data: addresses are dropped.
const AIRLINE_SITES = Object.freeze({
  american: 'aa.com', delta: 'delta.com', united: 'united.com', southwest: 'southwest.com',
  jetblue: 'jetblue.com', spirit: 'spirit.com', frontier: 'flyfrontier.com', alaska: 'alaskaair.com',
});

const asUrl = (raw) => {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : 'https://' + s;
  try {
    const u = new URL(withScheme);
    if (!/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$/i.test(u.hostname)) return null;
    return u;
  } catch { return null; }
};

export function contactLinks(rec) {
  if (!rec || typeof rec !== 'object') return [];
  const out = [];
  const u = asUrl(rec.website || rec.url);
  if (u) out.push({ kind: 'website', label: u.hostname.replace(/^www\./, ''), href: u.href.replace(/\/$/, u.pathname === '/' && !u.search ? '' : '/') });
  const digits = String(rec.phone || rec.dayOfPhone || '').replace(/[^\d]/g, '');
  if (digits.length >= 7) out.push({ kind: 'phone', label: String(rec.phone || rec.dayOfPhone).trim(), href: 'tel:' + digits });
  const email = String(rec.email || '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) out.push({ kind: 'email', label: email, href: 'mailto:' + email });
  return out;
}

export function airlineSite(name) {
  const key = String(name || '').trim().toLowerCase().split(/\s+/)[0];
  const host = AIRLINE_SITES[key];
  return host ? { kind: 'website', label: host, href: 'https://www.' + host } : null;
}

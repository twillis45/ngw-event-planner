// flightLink — read a pasted flight link's ADDRESS, never its page (owner 12/13/2026).
// Google's terms forbid automated reads of its pages and it has no public fare API, so nothing here is fetched.
// An address carries the route and dates and nothing else: no fare, no times. Those are never invented.
// readFlightLink(url) -> { from, to, depart, back, source } | null
const CODE = /^[A-Za-z]{3}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const yymmdd = (s) => (/^\d{6}$/.test(s) ? '20' + s.slice(0, 2) + '-' + s.slice(2, 4) + '-' + s.slice(4, 6) : null);
const done = (source, from, to, depart, back) =>
  (from && to && depart ? { from: from.toUpperCase(), to: to.toUpperCase(), depart, back: back || null, source } : null);

// a tfs value is base64url protobuf; its strings are the dates (YYYY-MM-DD) and the 3-letter airport codes
function fromTfs(tfs) {
  let bin;
  try {
    const b64 = String(tfs).replace(/-/g, '+').replace(/_/g, '/');
    bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  } catch (e) { return null; }
  const dates = bin.match(/\d{4}-\d{2}-\d{2}/g) || [];
  const codes = [];
  const re = /\x12\x03([A-Z]{3})/g; let m;
  while ((m = re.exec(bin))) codes.push(m[1]);
  if (!dates.length || codes.length < 2) return null;
  return done('Google Flights', codes[0], codes[1], dates[0], dates[1] && dates[1] !== dates[0] ? dates[1] : null);
}

export function readFlightLink(raw) {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch (e) { return null; }
  const host = u.hostname.replace(/^www\./, '');
  const parts = u.pathname.split('/').filter(Boolean);
  if (host === 'google.com' && parts[0] === 'travel' && parts[1] === 'flights') {
    const tfs = u.searchParams.get('tfs');
    if (tfs) return fromTfs(tfs);
    const q = u.searchParams.get('q') || '';
    const when = q.match(/\bon (\d{4}-\d{2}-\d{2})(?:.*?(?:returning|through|until|to) (\d{4}-\d{2}-\d{2}))?/i);
    // Google reads the route in either order: "from IAD to CUN" or "to CUN from IAD".
    const fwd = q.match(/\bfrom ([A-Za-z]{3})\b.*?\bto ([A-Za-z]{3})\b/i);
    const rev = q.match(/\bto ([A-Za-z]{3})\b.*?\bfrom ([A-Za-z]{3})\b/i);
    const [from, to] = fwd ? [fwd[1], fwd[2]] : rev ? [rev[2], rev[1]] : [];
    return from && when ? done('Google Flights', from, to, when[1], when[2]) : null;
  }
  if (host.endsWith('kayak.com') && parts[0] === 'flights') {
    const r = (parts[1] || '').split('-');
    if (r.length === 2 && CODE.test(r[0]) && CODE.test(r[1]) && ISO.test(parts[2] || '')) return done('Kayak', r[0], r[1], parts[2], ISO.test(parts[3] || '') ? parts[3] : null);
    return null;
  }
  if (host.endsWith('skyscanner.com') || host.endsWith('skyscanner.net')) {
    const i = parts.indexOf('flights');
    if (i < 0) return null;
    const [a, b, d1, d2] = parts.slice(i + 1);
    if (CODE.test(a || '') && CODE.test(b || '') && yymmdd(d1 || '')) return done('Skyscanner', a, b, yymmdd(d1), yymmdd(d2 || ''));
  }
  return null;
}

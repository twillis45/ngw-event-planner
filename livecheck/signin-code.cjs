// Sign in with an email code the OWNER requested from their own device (the request passes Cloudflare Turnstile as a
// person; automation never touches Turnstile). This only verifies that code with the app's public Supabase auth
// endpoint and writes a Playwright storage state holding the session, for signedin-kit / guests-e2e-signedin / deliver.
//   node livecheck/signin-code.cjs <email> <statefile> <codefile>
// The public URL and anon key are read from the live bundle at run time (never stored). The state file and the code
// file live in the scratchpad (mode 600) and are deleted after the run; nothing here is committed with a value in it.
const fs = require('fs');
const [EMAIL, STATE, CODEF] = process.argv.slice(2);
const BASE = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/';
const ORIGIN = new URL(BASE).origin;
(async () => {
  const html = await (await fetch(BASE)).text(); const main = (html.match(/assets\/index-[^"]+\.js/) || [])[0];
  const mainJs = await (await fetch(BASE + main)).text(); const chunk = (mainJs.match(/supabaseClient-[A-Za-z0-9]+\.js/) || [])[0];
  const sbc = await (await fetch(BASE + 'assets/' + chunk)).text();
  const url = (sbc.match(/https:\/\/[a-z0-9]+\.supabase\.co/) || [])[0];
  const keys = sbc.match(/sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g) || [];
  if (!url || !keys.length) throw new Error('could not read the public auth settings');
  const ref = new URL(url).host.split('.')[0];
  console.log('WAITING for code file', new Date().toISOString());
  let code = null; for (let i = 0; i < 300 && !code; i++) { try { code = (fs.readFileSync(CODEF, 'utf8').match(/\b\d{6}\b/) || [])[0]; } catch {} if (!code) await new Promise((r) => setTimeout(r, 3000)); }
  if (!code) { console.log('NO CODE'); process.exit(3); }
  let session = null; let last = '';
  // A brand-new account's first code is a "signup" code; later ones are "email" codes. Try email first, then signup.
  outer: for (const type of ['email', 'signup']) for (const key of keys) {
    const res = await fetch(url + '/auth/v1/verify', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ type, email: EMAIL, token: code }) });
    const j = await res.json().catch(() => ({})); last = type + ' ' + res.status + ' ' + (j.msg || j.error_description || j.error || '');
    if (res.ok && j.access_token) { session = j; break outer; }
    if (res.status === 400 && /expired|invalid/i.test(last) && type === 'signup') break outer;
  }
  try { fs.unlinkSync(CODEF); } catch {}
  if (!session) { console.log('VERIFY FAILED', last.slice(0, 120)); process.exit(2); }
  const value = JSON.stringify({ access_token: session.access_token, token_type: session.token_type, expires_in: session.expires_in, expires_at: session.expires_at || Math.floor(Date.now() / 1000) + (session.expires_in || 3600), refresh_token: session.refresh_token, user: session.user });
  fs.writeFileSync(STATE, JSON.stringify({ cookies: [], origins: [{ origin: ORIGIN, localStorage: [{ name: 'sb-' + ref + '-auth-token', value }] }] }), { mode: 0o600 });
  console.log('SIGNED IN', new Date().toISOString(), 'user id ends', String(session.user && session.user.id).slice(-4));
})().catch((e) => { console.log('ERR', String(e.message).slice(0, 140)); process.exit(1); });

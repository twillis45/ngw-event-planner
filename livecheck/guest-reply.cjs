// A guest replies from their invite link, in a fresh signed-out browser. Only the public reply and "opened" receipt may
// go out. Prints whether `FIND` text is on the page (e.g. a posted update).
//   [FIND=text] node livecheck/guest-reply.cjs <invite url> <screenshot> [send <answer: Yes|No|Maybe> <name>]
const { chromium } = require('playwright');
(async () => { const [url, shot, act, answer, name] = process.argv.slice(2); const net = []; const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York' });
  await c.route('**/*', (rt) => { const q = rt.request(); const u = new URL(q.url()); const m = q.method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue();
    const ok = /onrender\.com$/.test(u.host) && (/^\/api\/public\/rsvp\/[A-Za-z0-9_-]+$/.test(u.pathname) || /^\/api\/public\/invite\/[A-Za-z0-9_-]+\/opened$/.test(u.pathname));
    net.push((ok ? 'ALLOW ' : 'BLOCK ') + m + ' ' + u.host + u.pathname.replace(/(rsvp|invite)\/[^/]+/, '$1/<code>')); return ok ? rt.continue() : rt.abort(); });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 120)));
  await p.goto(url, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(4000);
  const full = () => p.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
  if (process.env.FIND) { const t = await full(); const i = t.indexOf(process.env.FIND); console.log('FIND:', i >= 0 ? t.slice(Math.max(0, i - 60), i + 80) : 'not found'); }
  if (act === 'send') { const pick = new RegExp('^' + ({ Yes: 'Yes, I', No: 'Can', Maybe: 'Maybe' }[answer] || 'Yes, I')); // the answers are radios now (was buttons)
    await p.getByRole('radio', { name: pick }).or(p.getByRole('button', { name: pick })).first().click().catch(() => {}); await p.waitForTimeout(500);
    await p.getByPlaceholder(/Your name/).first().fill(name || '').catch(() => {}); await p.getByRole('button', { name: 'Standard', exact: true }).first().click().catch(() => {});
    await p.getByRole('button', { name: 'Send my reply' }).first().click(); await p.waitForTimeout(4000); console.log('AFTER:', (await full()).replace(/^.*?(YOU.RE IN|THANKS|NOTED)/, '$1').slice(0, 160)); }
  await p.screenshot({ path: shot, type: 'jpeg', quality: 55 }); console.log('NET', JSON.stringify(net.filter((x) => !/sentry/.test(x))), 'errs', errs.length); await b.close(); })();

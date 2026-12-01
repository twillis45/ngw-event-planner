// #404 extras: Search Enter opens the highlighted result (1194+ keyboard); landscape 860x430 ☰ → "Jump to a section"
// lists each section once (19 expected). Both shells, sample plan, writes aborted, America/New_York.
//   node livecheck/extra-404.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-extra404'); fs.mkdirSync(OUT, { recursive: true });
const heading = (p) => p.evaluate(() => { const t = [...document.querySelectorAll('h1.lt, h2.lt, .lt')].find((e) => e.offsetParent) || document.querySelector('#sheet-title') || document.querySelector('.partpage h1, [data-part] h1, main h1, h1'); return t ? t.innerText.trim() : ''; });
const ctx = async (b, w, h, touch) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, timezoneId: 'America/New_York' });
  const posts = []; await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
  await c.addInitScript(() => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
    let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }); return { c, posts }; };
(async () => { const b = await chromium.launch(); const res = [];
  for (const shell of ['default', 'flags']) {
    const QS = shell === 'flags' ? '&shell=new&parts=new' : '';
    for (const [W, H] of [[1194, 834], [1440, 900], [1920, 1080]]) { const r = { test: 'enter', shell, W }; const { c, posts } = await ctx(b, W, H, false); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
      try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
        await p.keyboard.press('Control+k'); await p.waitForTimeout(600); await p.keyboard.type('your money'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
        r.opened = await heading(p); r.paletteGone = !(await p.locator('.palette').count());
        await p.screenshot({ path: path.join(OUT, `${shell}-${W}-enter.jpg`), type: 'jpeg', quality: 50 });
        await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
        await p.keyboard.press('Control+k'); await p.waitForTimeout(600); await p.keyboard.type('check'); await p.waitForTimeout(300); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(200);
        const want = (await p.locator('.palette .palette-row[aria-selected="true"] .palette-label, .palette .palette-row[aria-selected="true"]').first().innerText()).split('\n')[0].trim(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
        r.third = { want, got: await heading(p), sheet: await p.locator('.sheet:visible').count() }; await p.screenshot({ path: path.join(OUT, `${shell}-${W}-enter2.jpg`), type: 'jpeg', quality: 50 });
      } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
      r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare|challenges/i.test(x));
      r.ok = r.opened === 'Your money' && r.paletteGone && !!r.third && r.third.got.length > 0 && (r.third.got === r.third.want || r.third.want.startsWith(r.third.got) || r.third.got.startsWith(r.third.want)) && !errs.length && !r.posts.length && !r.error;
      res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); await c.close(); }
    { const r = { test: 'landscape', shell, W: 860, H: 430 }; const { c, posts } = await ctx(b, 860, 430, true); const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
      try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
        const mb = p.locator('[aria-label="Menu"]:visible, button:visible:has-text("☰")'); r.menuBtn = await mb.count();
        if (r.menuBtn) { await mb.first().click(); await p.waitForTimeout(800); r.menuTitle = ((await p.locator('#sheet-title').allInnerTexts())[0] || '').trim();
          const j = p.locator('.sheet').last().getByText('Jump to a section', { exact: false }); r.jump = await j.count();
          if (r.jump) { await j.first().click(); await p.waitForTimeout(900);
            Object.assign(r, await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet')].pop(); const ds = [...s.querySelectorAll('.sl-row, [data-door]')]; const names = ds.map((d) => ((d.querySelector('.f-name') || d.querySelector('span') || d).textContent || '').trim().split('\n')[0]);
              return { title: (document.querySelector('#sheet-title') || {}).innerText, doors: ds.length, unique: new Set(names).size, names, side: document.documentElement.scrollWidth > innerWidth + 1 }; })); } }
        await p.screenshot({ path: path.join(OUT, `${shell}-860x430-jump.jpg`), type: 'jpeg', quality: 50 });
      } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
      r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare|challenges/i.test(x));
      r.ok = r.doors === 19 && r.unique === 19 && !r.side && !errs.length && !r.posts.length && !r.error; res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); await c.close(); }
  }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log(`DONE ${res.filter((x) => x.ok).length}/${res.length} ok`); await b.close(); })();

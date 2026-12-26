// ─── MOTION R1: THE ONE HARNESS (owner 12/15/2026 19:12: "audit on movement as well. page transitions and get us to 10+") ───
// Shared by motionR1Audit.spec.mjs (writes review-artifacts/motion-r1/*.json and the BEFORE|AFTER contact sheets) and
// pageTransitionsAreOneRecipe.spec.mjs (the red-then-green gate). It boots a seeded plan (Brunch or Couples Trip, dark or light),
// installs ONE in-page recorder, and reports what the browser actually animated: property, duration, easing, delay, layout shift, long frames.
import { settled, goToStage } from './fixtures.mjs';

export const AT = '2026-12-15T10:00:00';
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const DAY = (id, d, extra = {}) => ({ id, week: 'This month', task: 'Step ' + id, done: false, leadDays: d, ...extra });
const BASE = { honoree: 'Todd', createdAt: '2026-11-20', startTime: '10:00', startTimeSource: 'host', guestMode: 'list', guestCountSource: 'host', vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 300, actual: 90 }], timeline: [DAY('a1', -3), DAY('b1', 4), DAY('c1', 9)] };
export const EVENTS = {
  brunch: { ...BASE, id: 'e2e-motion-brunch', name: 'Sunday brunch', type: 'Brunch', date: '2026-12-20', venue: 'The back porch', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestCount: 8, guestEstimate: 8, guests: Array.from({ length: 8 }, (_, i) => g(i, i < 5 ? 'Yes' : 'Pending')) },
  couples: { ...BASE, id: 'e2e-motion-couples', name: 'Napa getaway', type: 'Couples Trip', date: '2027-10-10', endDate: '2027-10-13', venue: 'Napa, CA', guestCount: 2, guestEstimate: 2, guests: [g(0, 'Yes'), g(1, 'Yes')] },
};
export const VPS = { d1440: { width: 1440, height: 900 }, t820: { width: 820, height: 1180, hasTouch: true }, p390: { width: 390, height: 844, hasTouch: true } };

export const boot = async (page, vp, { event = 'brunch', theme = 'dark', reduce = false } = {}) => {
  const e = EVENTS[event];
  await page.setViewportSize({ width: vp.width, height: vp.height });
  if (reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date(AT));
  await page.addInitScript(([ev, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, [e, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  await page.waitForTimeout(400);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await page.waitForTimeout(500);
};

// The recorder. rec.start(label) begins a window; rec.stop() resolves { animations, frames, longFrames, cls, ... }. Pure observation:
// it reads getAnimations() every frame and never touches the page.
export const installRecorder = (page) => page.evaluate(() => {
  const LAYOUT = /^(width|height|top|left|right|bottom|margin|padding|max-height|min-height|max-width|font-size|line-height|inset|flex|grid|border-width)/;
  const desc = (el) => { if (!el || !el.tagName) return '?'; const c = (el.className && el.className.baseVal === undefined ? String(el.className) : '').trim().split(/\s+/).slice(0, 2).join('.'); return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (c ? '.' + c : ''); };
  let R = null;
  const sample = () => {
    if (!R) return;
    const now = performance.now(); R.frames.push(now);
    for (const a of document.getAnimations()) {
      const ef = a.effect; if (!ef || !ef.getTiming) continue;
      const t = ef.getTiming(); const tgt = ef.target; const ps = ef.pseudoElement || '';
      const name = a instanceof CSSTransition ? 'transition:' + a.transitionProperty : a instanceof CSSAnimation ? 'animation:' + a.animationName : 'script';
      const key = desc(tgt) + ps + '|' + name;
      if (R.anims[key]) continue;
      let props = []; try { props = [...new Set(ef.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)))]; } catch (e) { /* ignore */ }
      R.anims[key] = { target: desc(tgt) + ps, kind: name, props, duration: t.duration, delay: t.delay, endDelay: t.endDelay, easing: t.easing, iterations: t.iterations, firstSeenMs: Math.round(now - R.t0), layout: props.some((p) => LAYOUT.test(p)) || (a.transitionProperty ? LAYOUT.test(a.transitionProperty) : false), infinite: t.iterations === Infinity };
    }
    R.raf = requestAnimationFrame(sample);
  };
  window.__rec = {
    start(label) {
      R = { label, t0: performance.now(), frames: [], anims: {}, cls: 0, longs: [], firstMutMs: null };
      R.po = []; try { const p = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) R.cls += e.value; }); p.observe({ type: 'layout-shift', buffered: false }); R.po.push(p); } catch (e) { /* none */ }
      try { const p = new PerformanceObserver((l) => { for (const e of l.getEntries()) R.longs.push(Math.round(e.duration)); }); p.observe({ type: 'long-animation-frame', buffered: false }); R.po.push(p); } catch (e) { /* none */ }
      R.mo = new MutationObserver(() => { if (R.firstMutMs == null) R.firstMutMs = Math.round(performance.now() - R.t0); }); R.mo.observe(document.body, { childList: true, attributes: true, subtree: true });
      document.addEventListener('pointerdown', R.pd = (e) => { R.pointerDown = Math.round(e.timeStamp - R.t0); }, true);
      document.addEventListener('click', R.ck = (e) => { R.click = Math.round(e.timeStamp - R.t0); }, true);
      R.raf = requestAnimationFrame(sample);
    },
    stop() {
      const out = R; cancelAnimationFrame(out.raf); out.po.forEach((p) => p.disconnect()); out.mo.disconnect();
      document.removeEventListener('pointerdown', out.pd, true); document.removeEventListener('click', out.ck, true);
      const fr = out.frames; const dt = fr.slice(1).map((t, i) => t - fr[i]);
      R = null;
      return { label: out.label, animations: Object.values(out.anims), frames: fr.length, frameMaxMs: Math.round(Math.max(0, ...dt)), framesOver50: dt.filter((d) => d > 50).length, framesOver20: dt.filter((d) => d > 20).length, longAnimationFrames: out.longs, cls: Math.round(out.cls * 10000) / 10000, firstMutationMs: out.firstMutMs, pointerDownMs: out.pointerDown ?? null, clickMs: out.click ?? null };
    },
  };
});

export const where = (page) => page.evaluate(() => {
  const a = document.activeElement; const d = (el) => el && el.tagName ? el.tagName.toLowerCase() + (el.getAttribute('data-yp-section') ? '[' + el.getAttribute('data-yp-section') + ']' : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '') : null;
  const sc = [...document.querySelectorAll('*')].filter((e) => e.scrollTop > 0 && e.clientHeight > 80).map((e) => d(e) + '=' + Math.round(e.scrollTop)).slice(0, 4);
  return { focus: d(a), inBody: a === document.body, winY: Math.round(window.scrollY), scrolled: sc, sheets: document.querySelectorAll('.sheet').length };
});

// Walk to a section the way the phone or the desktop does, naming only the click so the recorder sees it.
export const sectionDoor = (page, vp, name) => page.locator('[data-yp-section]', { hasText: name }).first();
export const toPlanTab = async (page, vp) => {
  if (vp.width < 1024) await goToStage(page, 'Your plan');   // the phone's bar; upright, the menu button's side view (owner 12/26/2026)
  else await page.locator('[data-shell-place="plan"]').first().click();
  await page.waitForTimeout(600);
};

// Run fn() inside a recorder window of `ms`. Returns the report.
export const record = async (page, label, fn, ms = 900) => {
  await page.evaluate((l) => window.__rec.start(l), label);
  await fn();
  await page.waitForTimeout(ms);
  return page.evaluate(() => window.__rec.stop());
};

// Press feedback: pointerdown -> the first frame that carries :active, and what the press looks like at rest (so "raised to sunken swap"
// versus "scale" is read from computed style, not from a screenshot).
export const press = async (page, loc) => {
  const box = await loc.boundingBox(); if (!box) return null;
  const sel = await loc.evaluate((el) => { el.setAttribute('data-motion-probe', '1'); return '[data-motion-probe]'; });
  const cs = () => loc.evaluate((el) => { const s = getComputedStyle(el); return { transform: s.transform, boxShadow: s.boxShadow.slice(0, 160), opacity: s.opacity, transition: s.transitionProperty + ' ' + s.transitionDuration + ' ' + s.transitionTimingFunction }; });
  // hover first, so a hover shadow is never mistaken for the press
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(350);
  const before = await cs();
  await loc.evaluate((el) => {
    window.__pr = null;
    el.addEventListener('pointerdown', (e) => {
      const t0 = e.timeStamp; let n = 0;
      const tick = () => { n++; if (el.matches(':active') || n > 40) { window.__pr = { activeAfterMs: Math.round((performance.now() - t0) * 10) / 10, frames: n, active: el.matches(':active') }; return; } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { once: true, capture: true });
  });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(450);
  const during = await cs(); const pr = await page.evaluate(() => window.__pr);
  await page.mouse.move(2, 2); await page.mouse.up(); await page.waitForTimeout(250);
  await loc.evaluate((el) => el.removeAttribute('data-motion-probe'));
  return { before, during, ...(pr || {}), swap: before.boxShadow !== during.boxShadow, scaled: before.transform !== during.transform };
};

// Frames: CDP screencast, then pick `n` evenly spaced between the click and click+spanMs. Returns [{ms, b64}].
export const screencast = async (page, fn, { spanMs = 520, n = 12 } = {}) => {
  const cdp = await page.context().newCDPSession(page); const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp * 1000, b64: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, everyNthFrame: 1 });
  await page.waitForTimeout(250);
  const t0 = Date.now(); await fn(); await page.waitForTimeout(spanMs + 150);
  await cdp.send('Page.stopScreencast'); await cdp.detach();
  const first = frames.find((f) => f.t >= t0 - 30)?.t ?? t0; const lastBefore = frames.filter((f) => f.t < t0).at(-1);
  const out = [];
  for (let i = 0; i < n; i++) { const target = t0 + (spanMs * i) / (n - 1); const f = frames.filter((x) => x.t <= target + 1).at(-1) || lastBefore || frames[0]; out.push({ ms: Math.round(target - t0), b64: f ? f.b64 : '', real: f ? Math.round(f.t - t0) : null }); }
  return { frames: out, delivered: frames.length, firstAfterMs: Math.round(first - t0) };
};
export const compositeSheet = async (browserPage, rows, outPath) => {
  const html = '<body style="margin:0;background:#111;color:#ddd;font:11px sans-serif">' + rows.map((r) => '<div style="padding:4px 6px">' + r.title + '</div><div style="display:flex;gap:2px">' + r.frames.map((f) => '<div style="text-align:center"><img style="width:' + r.w + 'px;display:block" src="data:image/jpeg;base64,' + f.b64 + '"/>' + f.ms + ' ms (frame ' + f.real + ')</div>').join('') + '</div>').join('') + '</body>';
  await browserPage.setContent(html); await browserPage.screenshot({ path: outPath, fullPage: true });
};

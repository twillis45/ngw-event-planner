import { settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
export const VP = {
  D: { name: '1440x900', w: 1440, h: 900, touch: false },
  IL: { name: '1180x820', w: 1180, h: 820, touch: true },
  IP: { name: '820x1180', w: 820, h: 1180, touch: true },
  P: { name: '390x844', w: 390, h: 844, touch: true, mobile: true },
};
export async function boot(browser, { vp, ev, today, look = 'neu', theme = 'dark' }) {
  const { ctx, page } = await newPage(browser, vp);
  const errors = []; page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  await page.clock.setFixedTime(new Date(today + 'T10:00:00'));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, theme]);
  await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme + '&noanalytics=1');
  await settled(page); await page.waitForTimeout(700);
  return { ctx, page, errors };
}
// Read the hero and the rest of Next step, in the page. Visible text and geometry only.
export const readHero = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && !e.closest('[inert],[aria-hidden="true"]'); };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
  const board = document.querySelector('.board[data-shell-view="next"]') || document.querySelector('section.board');
  const ask = document.querySelector('h2.ask') || document.querySelector('.cp-head, [data-neu-calm-top] h2');
  const hero = document.querySelector('.hero');
  const sel = 'button, a[href], [role="button"], input, select, textarea, [role="spinbutton"], [role="switch"], [tabindex="0"]';
  const desc = (e) => {
    const r = e.getBoundingClientRect(); const t = e.tagName.toLowerCase();
    const cls = String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className || '');
    return { tag: t, type: e.getAttribute('type') || '', role: e.getAttribute('role') || '', text: T(e).slice(0, 60), label: e.getAttribute('aria-label') || '', pressed: e.getAttribute('aria-pressed'), cls: cls.split(/\s+/).slice(0, 4).join('.'),
      w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), href: e.getAttribute('href') || '', disabled: !!e.disabled || e.getAttribute('aria-disabled') === 'true', data: Object.keys(e.dataset || {}).slice(0, 3).join(',') };
  };
  const heroCtl = hero ? [...hero.querySelectorAll(sel)].filter(vis).map(desc) : [];
  const heroText = T(hero);
  const askText = T(ask);
  // the rest of the board: everything not inside the hero
  const rest = board ? [...board.querySelectorAll(sel)].filter((e) => vis(e) && !(hero && hero.contains(e))).map(desc) : [];
  const restText = (() => { if (!board) return ''; const c = board.cloneNode(true); const h = c.querySelector('.hero'); if (h) h.remove(); return T(c); })();
  const emptyEl = document.querySelector('[data-shell-empty]'); const thenEl = document.querySelector('.then-fold');
  const calm = !!document.querySelector('[data-neu-calm]');
  return { emptyLine: emptyEl && vis(emptyEl) ? T(emptyEl) : '', thenFold: thenEl && vis(thenEl) ? T(thenEl) : '', ask: askText, heroText, heroCtl, rest, restText, calm, boardText: T(board), url: location.pathname + location.search, vw: innerWidth, vh: innerHeight };
});

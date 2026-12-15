// BOARD | BUILT composites for the raised-tile corner (owner 12/15 13:21: "side by side is ... the renders for our 10+ compared to existing
// vs the rendered"). The canvas boards YP1-D (1440, "Your plan" master and detail) and YP1 (390, every door as keys) are read from the
// artifact Xs2NMYKQ9LpKQv4iwF2nUv and kept as fixtures in review-artifacts/raise-corner/boards/. A board is rendered here with its own
// styles (the <x-dc> body, the <helmet> style, no runtime: the boards are static) and photographed at DPR 4 beside the BUILT tile, the
// same corner crop, same theme, same viewport. The canvas ships DARK tokens only: for light the board's geometry is drawn with the build's
// light palette (neuTokens.json color.light), and the composite says so. Both halves carry their corner excess and kink (cornerKit.mjs).
// Output: review-artifacts/raise-corner/[before/]sidebyside-board-<id>-<theme>-<size>.png ; numbers as "BOARD {json}". RC_PHASE=before|after.
import { test } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';
import { PNG, corner } from './cornerKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const PHASE = process.env.RC_PHASE || 'after';
const DIR = new URL('../review-artifacts/raise-corner/', import.meta.url).pathname;
const OUT = PHASE === 'before' ? DIR + 'before/' : DIR; fs.mkdirSync(OUT, { recursive: true });
const EV = { id: 'rc-1', name: 'Dana’s send-off', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(5), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  budget: [], timeline: [], guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes' }], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
const BOARDS = { 1440: 'YP1-D', 390: 'YP1' };
const camel = (k) => k.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

// the board as a static page; light = the same markup with the build's light palette
const boardHtml = (id, theme) => {
  let s = fs.readFileSync(DIR + `boards/${id}.dc.html`, 'utf8');
  const style = (s.match(/<helmet>([\s\S]*?)<\/helmet>/) || [, ''])[1].replace(/<link[^>]*>/g, '');
  let body = (s.match(/<x-dc>([\s\S]*?)<\/x-dc>/) || [, ''])[1].replace(/<helmet>[\s\S]*?<\/helmet>/, '');
  let css = style;
  if (theme === 'light') {
    const dk = TOK.color.dark, lt = TOK.color.light;
    const hex = {}; for (const k of Object.keys(dk)) if (/^#/.test(dk[k]) && /^#/.test(lt[k] || '') && !(dk[k].toUpperCase() in hex)) hex[dk[k].toUpperCase()] = lt[k];
    hex['#686D75'] = lt.edge || hex['#686D75'];
    const sub = (t) => t.replace(/--neu-([a-z0-9-]+):(#[0-9A-Fa-f]{6})/g, (m, name, v) => { const k = camel(name); return lt[k] && /^#/.test(lt[k]) ? `--neu-${name}:${lt[k]}` : m; })
      .replace(/#[0-9A-Fa-f]{6}\b/g, (h) => hex[h.toUpperCase()] || h);
    // the board has ONE edge color and draws it top-left on a raised tile; in the light look that line is the white one (neuTokens rim.light.raise)
    css = sub(css); body = sub(body);
    css = css.replace(/(\.rz::after\{[^}]*inset 1px 1px 0 )(var\(--neu-edge\)|#[0-9A-Fa-f]{6})/, `$1${lt.edgeHi}`);
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body style="margin:0">${body}</body></html>`;
};

for (const theme of ['light', 'dark']) for (const w of [1440, 390]) {
  test(`board ${BOARDS[w]} | built, ${theme} ${w}`, async ({ browser }) => {
    const h = w === 1440 ? 900 : 844;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 4, hasTouch: w < 500 });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    if (w >= 1280) await page.locator('.srail-place', { hasText: 'Your plan' }).first().click();
    else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await settled(page); await page.waitForTimeout(500);
    const builtSel = '.yp-row[data-yp-part]:not([data-yp-open]):not([data-yp-sel]), .yp-row[data-yp-section]:not([data-yp-open]):not([data-yp-sel])';

    const shoot = async (pg, loc) => {
      await loc.scrollIntoViewIfNeeded(); await pg.mouse.move(0, 0); await pg.waitForTimeout(300);
      const b = await loc.boundingBox();
      const css = await loc.evaluate((e) => { const c = getComputedStyle(e); const a = getComputedStyle(e, '::after'); return { R: parseFloat(c.borderTopLeftRadius), boxShadow: c.boxShadow, afterShadow: a.boxShadow, h: e.getBoundingClientRect().height }; });
      const x0 = Math.max(0, b.x - 24), y0 = Math.max(0, b.y - 24), S = 100;
      const buf = await pg.screenshot({ clip: { x: x0, y: y0, width: S, height: S } });
      return { buf, css, ...corner(PNG.sync.read(buf), (b.x - x0 + css.R) * 4, (b.y - y0 + css.R) * 4, css.R, 4) };
    };
    const built = await shoot(page, page.locator(builtSel).filter({ visible: true }).first());

    const bp = await ctx.newPage();
    await bp.route('**/*', (r) => r.abort());
    await bp.setViewportSize({ width: BOARDS[w] === 'YP1-D' ? 1440 : 390, height: BOARDS[w] === 'YP1-D' ? 900 : 844 });
    await bp.setContent(boardHtml(BOARDS[w], theme), { waitUntil: 'domcontentloaded' });
    const board = await shoot(bp, bp.locator('a.rz[style*="height:74px"]').nth(1));

    const row = (t, m, who) => `<div style="width:420px"><img src="data:image/png;base64,${m.buf.toString('base64')}" width="400" height="400" style="display:block;border:1px solid #888"><div style="font:700 20px system-ui;margin-top:8px">${t}</div><div style="font:14px system-ui;color:#333">${who}</div><div style="font:14px ui-monospace,monospace;margin-top:4px">corner excess ${m.excess} · kink ${m.kink}</div><div style="font:12px ui-monospace,monospace;color:#555;margin-top:4px">r ${m.css.R}px · ${(m.css.boxShadow || '').slice(0, 150)}</div></div>`;
    const cp = await ctx.newPage(); await cp.setViewportSize({ width: 920, height: 640 });
    const note = theme === 'light' ? 'Board geometry with the build’s light palette (the canvas ships dark tokens only).' : 'Board as drawn on the canvas (its edge is #686D75; the build’s dark rim is the owner’s 12/10 between-value).';
    await cp.setContent(`<body style="margin:0;padding:20px;background:#fff;display:flex;gap:40px;flex-wrap:wrap">${row('BOARD', board, `${BOARDS[w]}, ${theme}, ${w}. ${note}`)}${row('BUILT', built, `Your plan page tile, ${theme}, ${w}, phase: ${PHASE}`)}</body>`);
    await cp.screenshot({ path: OUT + `sidebyside-board-${BOARDS[w]}-${theme}-${w}.png`, fullPage: true });
    console.log('BOARD ' + JSON.stringify({ theme, w, phase: PHASE, board: { ...board, buf: undefined }, built: { ...built, buf: undefined } }));
    await ctx.close();
  });
}

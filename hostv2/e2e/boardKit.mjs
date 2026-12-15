// The canvas boards as static pages (the boards need no runtime): the <x-dc> body plus its <helmet> style. The canvas ships DARK tokens only; for
// light the board's geometry is drawn with the build's light palette (neuTokens.json color.light). Shared by boardVsBuilt and darkEdgesBoard. Not a spec.
import fs from 'node:fs';
export const BOARD_DIR = new URL('../review-artifacts/raise-corner/boards/', import.meta.url).pathname;
const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const camel = (k) => k.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

// the board as a static page; light = the same markup with the build's light palette
export const boardHtml = (id, theme) => {
  let s = fs.readFileSync(BOARD_DIR + `${id}.dc.html`, 'utf8');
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


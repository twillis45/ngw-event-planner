// ─── THE SPLASH, ONE SOURCE (owner 12/26/2026, "Build No shadow") ─────────────────────────────────────────────
// The first paint (index.html, before any app script) and the app's splash draw the SAME markup with the SAME
// stylesheet, both made here: vite.config.js puts them into index.html, HostShellV2 draws the markup again under its
// cover. So the dot the host sees first is the dot the name forms around. Every number and color is neuTokens.json.
import tokens from './neuTokens.json';
import { THEME_KEY } from './themeKey.js';

const S = tokens.splash, M = tokens.motion, C = tokens.color;
export const SPLASH_MSG = 'Getting your plan…';
// Addresses that are a guest's or a helper's page, or the stay cockpit: no splash, the plain loading dot stays (main.jsx routes them).
const NOT_THE_HOST = ['rsvp', 'vendor', 'helper', 'family', 'invite-preview'];

export const splashStage = ({ words, tag }) => {
  const word = (w) => `<span class="splash-word">${w}</span>`;
  return '<div class="splash-stage"><div class="splash-box">'
    + `<div class="splash-name"><span class="splash-line">${words[0].split(' ').map(word).join(' ')}</span> `
    + `<span class="splash-line">${word(words[1])}<span class="splash-period"><i class="splash-dot"></i><span class="splash-msg">${SPLASH_MSG}</span></span></span></div>`
    + `<div class="splash-tag"><span>${tag[0]}</span> <span>${tag[1]}</span></div>`
    + '<i class="splash-grip"></i></div></div>';
};

const vars = (t) => {
  const c = C[t], dark = t === 'dark';
  return `--spl-page:${c.page};--spl-ink:${c.inkHi};--spl-muted:${c.muted};--spl-dot:${c.accentInk};--spl-grip:${c.edge};`
    + `--spl-lip:${dark ? c.edgeSoft : c.edgeHi};--spl-edge:${dark ? c.shDeep : c.shDark};`
    + `--spl-drop:${dark ? c.shDeep : `color-mix(in srgb, ${c.ink} ${S.cover.dropMix}%, transparent)`}`;
};

export const splashCss = () => {
  const { name: n, top: t, tag: g, cover: v, dot: d, grip, from } = S;
  const z = ([w, h]) => `--z:min(${w}cqw,${h}cqh)`;
  const foot = ([px, share]) => `--foot:min(${px}px,${share}cqh)`;
  const i = (k) => `${k * M.dur.splashStagger}ms`;
  return [
    `:root{${vars('dark')}}[data-spl-theme="light"]{${vars('light')}}`,
    '.splash-stage{position:absolute;inset:0;container-type:size;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}',
    `.splash-box{position:absolute;inset:0;${z(n.phone)};--lines:3;--tagf:${g.phone}px;--taglines:2;${foot(g.footPhone)};--share:${t.share}cqh;--room:${t.room}cqh;--floor:${t.floor}px}`,
    `.splash-name{position:absolute;left:0;right:0;padding-left:${n.inset}px;text-align:left;white-space:nowrap;color:var(--spl-ink);font-weight:${n.weight};letter-spacing:${n.trackingEm}em;line-height:${n.leading};font-size:var(--z);`
      + `top:max(var(--floor),min(var(--share),calc(100cqh - var(--foot) - var(--taglines) * var(--tagf) * ${g.leading} - ${t.gap}px - min(var(--room), var(--z) * ${t.roomEm}) - var(--lines) * ${n.leading} * var(--z))))}`,
    '.splash-line{display:block}.splash-line:first-child .splash-word{display:block}',
    '.splash-word{display:inline-block;opacity:0}',
    `.splash-period{display:inline-block;position:relative;width:${d.em}em;height:${d.em}em;margin-left:${d.gapEm}em}`,
    '.splash-dot{position:absolute;inset:0;border-radius:50%;background:var(--spl-dot)}',
    `.splash-msg{position:absolute;left:calc(100% + ${d.gap}px);top:50%;transform:translateY(-50%);font-size:${d.font}px;font-weight:400;letter-spacing:0;line-height:${g.leading};color:var(--spl-muted)}`,
    `.splash-tag{position:absolute;left:0;right:0;bottom:var(--foot);padding-left:${n.inset}px;text-align:left;font-size:var(--tagf);font-weight:${g.weight};line-height:${g.leading};color:var(--spl-muted);opacity:0}`,
    '.splash-tag>span{display:block}.splash-tag>span::first-letter{text-transform:uppercase}',
    `.splash-grip{position:absolute;left:50%;bottom:${grip.bottom}px;width:${grip.width}px;height:${grip.height}px;margin-left:${-grip.width / 2}px;border-radius:${grip.height / 2}px;background:var(--spl-grip);opacity:0}`,
    `@container (max-width:${from.msgUnder - 1}px){.splash-msg{left:auto;right:0;top:calc(100% + ${d.gap}px);transform:none}}`,
    `@container (min-width:${from.mid}px){.splash-box{${z(n.mid)};--lines:2;--tagf:${g.mid}px;${foot(g.footMid)}}.splash-name,.splash-tag{padding-left:0;text-align:center}.splash-line:first-child .splash-word{display:inline-block}}`,
    `@container (min-width:${from.wide}px){.splash-box{${z(n.wide)};--tagf:clamp(${g.wide[0]}px,${g.wide[1]}cqh,${g.wide[2]}px);--share:${t.shareWide}cqh;--room:${t.roomWide}cqh}}`,
    `@container (min-width:${from.mid}px) and (max-height:${from.shortUnder - 1}px){.splash-box{--foot:${g.footShort}px;--taglines:1;--floor:${t.floorShort}px;--room:${t.roomWide}cqh}.splash-tag>span{display:inline-block}}`,
    // ── the app's splash: a clear frame over the app, the cover inside it ──
    `.splash{position:absolute;inset:0;z-index:${tokens.layer.splash};cursor:pointer;touch-action:manipulation;overflow:hidden}`,
    `.splash-lid{position:absolute;left:0;right:0;top:0;height:calc(100% + ${v.over}px);background:var(--spl-page);border-radius:0 0 ${v.radius}px ${v.radius}px;will-change:transform;`
      + `box-shadow:0 ${v.dropY}px ${v.dropBlur}px var(--spl-drop),inset 0 -${v.lip}px 0 var(--spl-lip),inset 0 -${v.edge}px 0 var(--spl-edge)}`,
    `.splash-lid>.splash-stage{bottom:${v.over}px}`,
    '.splash-fly{position:absolute;display:none;border-radius:50%;background:var(--spl-dot);pointer-events:none}',
    '@keyframes spl-in{from{opacity:0}to{opacity:1}}@keyframes spl-out{from{opacity:1}to{opacity:0}}',
    `.splash .splash-word{animation:spl-in ${M.dur.bloom}ms ${M.ease.out} both}`,
    `.splash .splash-line:first-child .splash-word+.splash-word{animation-delay:${i(1)}}.splash .splash-line+.splash-line .splash-word{animation-delay:${i(2)}}`,
    `.splash .splash-tag,.splash .splash-grip{animation:spl-in ${M.dur.bloom}ms ${M.ease.out} ${M.dur.settle}ms both}`,
    `.splash .splash-msg{animation:spl-out ${M.dur.press}ms both}`,
    '@media (prefers-reduced-motion:reduce){.splash .splash-word,.splash .splash-tag,.splash .splash-grip{animation:none;opacity:1}.splash .splash-msg{animation:none;opacity:0}}',
    // ── the first paint: the same stage, letters not yet there ──
    'html:not([data-spl]) .preboot>.splash-stage{display:none}',
    'html[data-spl] .preboot{background:var(--spl-page)}html[data-spl] .preboot>.preboot-dot,html[data-spl] .preboot>.preboot-msg{display:none}',
  ].join('\n');
};

// The first paint's one script (emitted as splash-boot.js; a file because the content security policy refuses inline script):
// is this the host's address, and which theme did this browser save.
export const bootScript = () => `(function(){try{var q=new URLSearchParams(location.search);
if(${JSON.stringify(NOT_THE_HOST)}.some(function(k){return q.get(k)})||q.get('demo')==='lodging')return;
var t=q.get('theme');if(t!=='light'&&t!=='dark'){try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}}t=t==='light'?'light':'dark';
var d=document.documentElement;d.setAttribute('data-spl','');d.setAttribute('data-spl-theme',t);
var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?${JSON.stringify(C.light.page)}:${JSON.stringify(C.dark.page)});}catch(e){}})();
`;

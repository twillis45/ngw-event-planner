#!/usr/bin/env python3
# Builds accents.json + accents.md from raw-light.json / raw-dark.json (values read off the live DOM by probe.cjs).
import json, colorsys, re, os
D = os.path.dirname(os.path.abspath(__file__))
R = {t: json.load(open(f'{D}/raw-{t}.json')) for t in ('light', 'dark')}

def hx(c): return '#%02X%02X%02X' % tuple(round(x) for x in c[:3])
def over(top, bot):
    a = top[3] if len(top) > 3 else 1
    return [top[i] * a + bot[i] * (1 - a) for i in range(3)] + [1]
def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(x) for x in c[:3]); return 0.2126 * r + 0.7152 * g + 0.0722 * b
def cr(a, b):
    la, lb = lum(a), lum(b); hi, lo = max(la, lb), min(la, lb); return round((hi + 0.05) / (lo + 0.05), 2)
def hsl(c):
    h, l, s = colorsys.rgb_to_hls(*(x / 255 for x in c[:3])); return [round(h * 360), round(s * 100), round(l * 100)]
def parse_grad(raw):
    return [[int(x) for x in m] for m in re.findall(r'rgb\((\d+), (\d+), (\d+)\)', raw)]

# role, screen, matcher(hit) , prop, kind ('text' = color on composited ground, 'fill' = bg composited on parent ground, 'border', 'cta')
ROWS = [
 ('ok / success text', 'home', lambda h: 'yp-st is-done' in h['cls'], 'color', 'text', 'span.yp-st.is-done (Your plan list)'),
 ('ok text in ok-tint chip', 'vendors', lambda h: 'vc-pill good' in h['cls'], 'color', 'text', 'button.vc-pill.good (vendor card)'),
 ('ok-tint chip fill', 'vendors', lambda h: 'vc-pill good' in h['cls'], 'background', 'fill', 'button.vc-pill.good background'),
 ('ok fill (RSVP yes bar / dot)', 'guests', lambda h: h['tag'] == 'i' and h['cls'] == 'yes', 'background', 'fill', '.hbar[data-headcount] > i.yes'),
 ('ok fill (money spent bar)', 'budget', lambda h: h['tag'] == 'i' and h['cls'] == 'spent', 'background', 'fill', '.hbar.partbar > i.spent'),
 ('progress bar: done segment (--seg-done)', 'home', lambda h: 'eprog-seg is-done' in h['cls'], 'background', 'fill', 'span.eprog-seg.is-done'),
 ('progress bar: open segment (--seg-open)', 'home', lambda h: h['cls'] == 'eprog-seg', 'background', 'fill', 'span.eprog-seg'),
 ('warn text in warn chip', 'vendors', lambda h: 'vc-chip warn' in h['cls'], 'color', 'text', 'span.vc-chip.warn (vendor card)'),
 ('warn chip fill (--warn-tint)', 'vendors', lambda h: 'vc-chip warn' in h['cls'], 'background', 'fill', 'span.vc-chip.warn background'),
 ('warn late tag (Next step)', 'home', lambda h: h['cls'] == 'of' and h['tok'] == '--warn', 'color', 'text', '.card-top > span.of'),
 ('warn fill (RSVP no bar)', 'guests', lambda h: h['tag'] == 'i' and h['cls'] == 'no', 'background', 'fill', '.hbar[data-headcount] > i.no'),
 ('steel-soft text (badge "our pick")', 'home', lambda h: 'decopt-badge' in h['cls'] and h['prop'] == 'color', 'color', 'text', 'span.decopt-badge'),
 ('link (a, steel-soft)', 'guests', lambda h: h['tag'] == 'a', 'color', 'text', 'aside.gk-gdetail .seg.reach > a'),
 ('back link (steel-soft)', 'guests', lambda h: 'backbtn' in h['cls'], 'color', 'text', '.navbar > button.backbtn'),
 ('steel-soft text on steel-tint chip', 'vendors', lambda h: h['cls'] == 'vc-pill' and h['tok'] == '--steel-soft', 'color', 'text', 'button.vc-pill (status picker, selected)'),
 ('steel-tint selected row fill', 'guests', lambda h: 'srail-row on' in h['cls'], 'background', 'fill', 'button.srail-row.on (side rail)'),
 ('steel border (picked option)', 'home', lambda h: 'decopt pick' in h['cls'], 'border', 'fill', 'button.decopt.pick border'),
 ('neutral chip text (vendor "who")', 'vendors', lambda h: h['cls'] == 'chip' and h['prop'] == 'color', 'color', 'text', '.vd-group[data-vgroup=who] > button.chip'),
 ('CTA label on gradient', 'home', lambda h: 'decopt-go' in h['cls'] and h['prop'] == 'color', 'color', 'cta', 'button.cta.decopt-go'),
 ('CTA fill vs page', 'home', lambda h: 'decopt-go' in h['cls'] and h['prop'] == 'bgimage', 'bgimage', 'ctafill', 'button.cta.decopt-go background'),
]

def measure(t, scr, m, prop, kind):
    hits = R[t]['screens'][scr]['hits']
    h = next((x for x in hits if m(x) and x['prop'] == prop), None)
    if not h: return None
    g = h['ground'][:3]
    o = {'text': h['text'], 'sel': h['sel'], 'token': h['tok'], 'raw': h['raw'], 'fontSize': h['fontSize'], 'fontWeight': h['fontWeight']}
    if kind == 'text':
        c = over(h['val'], g); o.update(hex=hx(c), ground=hx(g), contrast=cr(c, g), hsl=hsl(c))
    elif kind == 'fill':
        c = over(h['val'], g); o.update(hex=hx(c), ground=hx(g), contrast=cr(c, g), hsl=hsl(c))
        if h['val'][3] < 1: o['translucent'] = '%s @ α%.2f' % (hx(h['val']), h['val'][3])
    elif kind == 'cta':
        bg = next(x for x in hits if m(x) and False) if False else None
        gh = next(x for x in hits if x['sel'] == h['sel'] and x['prop'] == 'bgimage')
        stops = parse_grad(gh['raw']); c = h['val']
        crs = [cr(c, s) for s in stops]
        o.update(hex=hx(c), ground='gradient ' + '→'.join(hx(s) for s in stops), contrast=min(crs), contrast_per_stop=crs, hsl=hsl(c))
    elif kind == 'ctafill':
        stops = parse_grad(h['raw']); mid = stops[len(stops) // 2]
        o.update(hex=hx(mid) + ' (mid stop)', stops=[hx(s) for s in stops], ground=hx(g), contrast=min(cr(s, g) for s in stops), hsl=hsl(mid))
    o['groundImg'] = h.get('groundImg'); o['rect'] = h['rect']; o['oklch'] = oklch(hx_to_rgb(o['hex'][:7]))
    # pixel cross-check from the screenshot: fill center, and the ground a few px outside the element (left of it)
    try:
        from PIL import Image
        im = Image.open(f'{D}/shot-{t}-{scr}.png').convert('RGB'); x, y, w, hh = h['rect']
        if kind in ('fill', 'ctafill'): o['px_fill'] = hx(im.getpixel((x + w // 2, y + hh // 2)))
        gx = x - 6 if x >= 8 else x + w + 6
        o['px_ground_outside'] = hx(im.getpixel((min(gx, im.width - 1), y + hh // 2)))
    except Exception as e: o['px_err'] = str(e)[:80]
    return o

def hx_to_rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def oklch(c):
    import math
    def lin(v):
        v /= 255; return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (lin(x) for x in c[:3])
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b; m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b; s_ = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s_ = l ** (1 / 3), m ** (1 / 3), s_ ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s_; A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s_; B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s_
    return [round(L * 100, 1), round(math.hypot(A, B), 3), round(math.degrees(math.atan2(B, A)) % 360)]

def dh(a, b):
    d = abs(a - b) % 360; return min(d, 360 - d)

rows = []
for role, scr, m, prop, kind, where in ROWS:
    L = measure('light', scr, m, prop, kind); Dk = measure('dark', scr, m, prop, kind)
    r = {'role': role, 'screen': scr, 'where': where, 'light': L, 'dark': Dk}
    if L and Dk: r['dHue'] = dh(L['hsl'][0], Dk['hsl'][0]); r['dSat'] = L['hsl'][1] - Dk['hsl'][1]; r['dLight'] = L['hsl'][2] - Dk['hsl'][2]; r['dOkC'] = round(L['oklch'][1] - Dk['oklch'][1], 3); r['dOkH'] = dh(L['oklch'][2], Dk['oklch'][2])
    rows.append(r)

# token-level (root) comparison
TOK = ['--ok', '--seg-done', '--warn', '--warn-tint', '--honey', '--danger', '--steel', '--steel-soft', '--progress', '--on-steel']
tokrows = []
for k in TOK:
    lv, dv = R['light']['tokens'][k], R['dark']['tokens'][k]
    def hh(v):
        m = re.match(r'#([0-9a-fA-F]{6})$', v)
        return [int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4)] if m else None
    lc, dc = hh(lv), hh(dv)
    e = {'token': k, 'light': lv, 'dark': dv}
    if lc and dc:
        e.update(lightOklch=oklch(lc), darkOklch=oklch(dc), lightHsl=hsl(lc), darkHsl=hsl(dc), dHue=dh(hsl(lc)[0], hsl(dc)[0]), dSat=hsl(lc)[1] - hsl(dc)[1],
                 lightOnBg=cr(lc, hh(R['light']['tokens']['--bg'])), darkOnBg=cr(dc, hh(R['dark']['tokens']['--bg'])))
    tokrows.append(e)

out = {'url': 'https://events.noguessworksystems.com/hostv2/', 'viewport': '1194x834', 'build': R['light']['build'], 'buildDark': R['dark']['build'],
       'rootTokens': {'light': R['light']['tokens'], 'dark': R['dark']['tokens']}, 'tokenCompare': tokrows, 'rows': rows,
       'notFoundAt1194': ['"now" segment (.pp-seg.is-now / .tt-part.is-now) - not rendered at 1194x834 landscape; also absent at 834x1194 portrait for this plan state (parts are only done/open)',
                          '--progress (lavender in-progress tier) - no element painted with it on home/guests/vendors/budget/tasks/food/venue',
                          '--danger / --danger-text - no element painted with it on the screens visited'],
       'safety': {'light': R['light']['safety'], 'dark': R['dark']['safety']},
       'method': 'Colors = getComputedStyle on live elements; root tokens = getPropertyValue on :root. Ground = background-colors of ancestors composited (alpha) up to the first opaque one; the app canvas radial-gradient glow (background-image on div.app) is NOT composited into ground. Contrast = WCAG 2.x relative luminance.'}
json.dump(out, open(f'{D}/accents.json', 'w'), indent=1)

def cell(o, k):
    if not o: return 'not found'
    v = o.get(k)
    if k == 'hsl': return '%d°, %d%%, %d%%' % tuple(v)
    if k == 'contrast': return '%.2f' % v
    return str(v)
lines = ['| role | where (selector · example text) | LIGHT hex | ground | contrast | HSL | DARK hex | ground | contrast | HSL | Δhue | Δsat (L−D) |', '|' + '---|' * 12]
for r in rows:
    L, Dk = r['light'], r['dark']; ex = (L or Dk or {}).get('text', '')
    lt = (' (' + L['translucent'] + ')') if L and L.get('translucent') else ''
    dt = (' (' + Dk['translucent'] + ')') if Dk and Dk.get('translucent') else ''
    lines.append('| %s | `%s` · "%s" | %s%s | %s | %s | %s | %s%s | %s | %s | %s | %s | %s |' % (
        r['role'], r['where'], ex[:28], cell(L, 'hex'), lt, cell(L, 'ground'), cell(L, 'contrast'), cell(L, 'hsl'),
        cell(Dk, 'hex'), dt, cell(Dk, 'ground'), cell(Dk, 'contrast'), cell(Dk, 'hsl'), r.get('dHue', '–'), ('%+d' % r['dSat']) if 'dSat' in r else '–'))
tl = ['| token (:root) | light | HSL | on --bg | dark | HSL | on --bg | Δhue | Δsat (L−D) |', '|' + '---|' * 9]
for e in tokrows:
    if 'lightHsl' in e:
        tl.append('| `%s` | %s | %d°, %d%%, %d%% | %.2f | %s | %d°, %d%%, %d%% | %.2f | %d | %+d |' % (e['token'], e['light'], *e['lightHsl'], e['lightOnBg'], e['dark'], *e['darkHsl'], e['darkOnBg'], e['dHue'], e['dSat']))
    else:
        tl.append('| `%s` | %s | | | %s | | | | |' % (e['token'], e['light'], e['dark']))
open(f'{D}/_table.md', 'w').write('\n'.join(lines) + '\n\n' + '\n'.join(tl) + '\n')
print('\n'.join(lines)); print(); print('\n'.join(tl))

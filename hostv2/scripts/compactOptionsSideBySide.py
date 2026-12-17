#!/usr/bin/env python3
"""BEFORE | AFTER crops of the Who's going traveler card (owner 12/16/2026). Reads <dir>/before-<seed>-<w>-<theme>.png and
after-... written by e2e/compactOptionsMeasure.spec.mjs (CO_TAG=before / after, CO_CROP=<dir>); writes
review-artifacts/compact-options/sidebyside-<seed>-<w>-<theme>.png. No canvas board draws the traveler card or its allergy and diet
pickers (audit section D), so there is no BOARD column.
usage: python3 scripts/compactOptionsSideBySide.py <crop dir>"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'review-artifacts', 'compact-options')
os.makedirs(out, exist_ok=True)
def font(size):
    for f in ('/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/SFNS.ttf'):
        try: return ImageFont.truetype(f, size)
        except Exception: pass
    return ImageFont.load_default()
for seed in ('cancun',):
    for w in ('1440', '390'):
        for theme in ('dark', 'light'):
            a_p, b_p = f'{src}/before-{seed}-{w}-{theme}.png', f'{src}/after-{seed}-{w}-{theme}.png'
            if not (os.path.exists(a_p) and os.path.exists(b_p)): continue
            a, b = Image.open(a_p).convert('RGB'), Image.open(b_p).convert('RGB')
            bg, fg = ((17, 17, 17), (255, 255, 255)) if theme == 'dark' else ((221, 221, 221), (17, 17, 17))
            pad, top = 20, 44
            im = Image.new('RGB', (a.width + b.width + pad * 3, max(a.height, b.height) + top + pad), bg)
            d = ImageDraw.Draw(im); f = font(26)
            d.text((pad, 8), f'BEFORE  {a.height}px', fill=fg, font=f); d.text((a.width + pad * 2, 8), f'AFTER  {b.height}px', fill=fg, font=f)
            im.paste(a, (pad, top)); im.paste(b, (a.width + pad * 2, top))
            p = os.path.join(out, f'sidebyside-{seed}-{w}-{theme}.png'); im.save(p); print('wrote', os.path.basename(p))

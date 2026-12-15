#!/usr/bin/env python3
"""Side-by-side composites for the lodging steps (owner 12/15/2026). Reads review-artifacts/lodging-find/{before,after}/*.png written by
e2e/lodgingFindShots.spec.mjs and board-LD1-dark-390.png; writes, in review-artifacts/lodging-find/:
  sidebyside-<theme>-<size>.png                 BEFORE | AFTER, the Go look step      (other steps: sidebyside-<step>-<theme>-<size>.png)
  sidebyside-board-LD1-<theme>-<size>.png       BOARD | BUILT (before): the canvas board LD1 exists for dark 390 only
  sidebyside-built-redesign-<theme>-<size>.png  BUILT (before) | REDESIGN (after), the same as BEFORE | AFTER, named for the owner's 13:21 ask
usage: python3 scripts/lodgingFindSideBySide.py"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'review-artifacts', 'lodging-find')
def font(size):
    for f in ('/System/Library/Fonts/Helvetica.ttc', '/System/Library/Fonts/SFNS.ttf'):
        try: return ImageFont.truetype(f, size)
        except Exception: pass
    return ImageFont.load_default()
def side(left, right, labels, theme, out):
    a, b = Image.open(left).convert('RGB'), Image.open(right).convert('RGB')
    bg, fg = ((17, 17, 17), (255, 255, 255)) if theme == 'dark' else ((221, 221, 221), (17, 17, 17))
    pad, top = 20, 44
    h = max(a.height, b.height)
    im = Image.new('RGB', (a.width + b.width + pad * 3, h + top + pad), bg)
    d = ImageDraw.Draw(im); f = font(26)
    d.text((pad, 8), labels[0], fill=fg, font=f); d.text((a.width + pad * 2, 8), labels[1], fill=fg, font=f)
    im.paste(a, (pad, top)); im.paste(b, (a.width + pad * 2, top)); im.save(out)
    print('wrote', os.path.basename(out))
made = 0
for step in ('', 'town-', 'weigh-', 'pick-', 'booked-'):
    for theme in ('dark', 'light'):
        for size in ('1440', '390'):
            n = f'{step}{theme}-{size}.png'
            b, a = os.path.join(HERE, 'before', n), os.path.join(HERE, 'after', n)
            if not (os.path.exists(b) and os.path.exists(a)): continue
            side(b, a, ('BEFORE (origin/neu-preview)', 'AFTER (neu-lodging-find)'), theme, os.path.join(HERE, f'sidebyside-{n}'))
            made += 1
            if step == '':
                side(b, a, ('BUILT (before)', 'YOUR REDESIGN'), theme, os.path.join(HERE, f'sidebyside-built-redesign-{n}'))
board, built = os.path.join(HERE, 'board-LD1-dark-390.png'), os.path.join(HERE, 'before', 'dark-390.png')
if os.path.exists(board) and os.path.exists(built):
    side(board, built, ('BOARD LD1 (canvas target)', 'BUILT (origin/neu-preview)'), 'dark', os.path.join(HERE, 'sidebyside-board-LD1-dark-390.png'))
    after = os.path.join(HERE, 'after', 'dark-390.png')
    if os.path.exists(after):
        side(board, after, ('BOARD LD1 (canvas target)', 'YOUR REDESIGN'), 'dark', os.path.join(HERE, 'sidebyside-board-LD1-redesign-dark-390.png'))
if not made: sys.exit('no before/after pairs found; run e2e/lodgingFindShots.spec.mjs with LF_PHASE=before and LF_PHASE=after')

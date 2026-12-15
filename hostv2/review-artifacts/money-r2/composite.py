# BOARD | BUILT before | BUILT after, labeled. usage: python3 composite.py   (run from this folder; reads boards/ and shots/)
from PIL import Image, ImageDraw
import os
H = 760
def fit(p):
    im = Image.open(p).convert('RGB'); r = H / im.height
    return im.resize((int(im.width * r), H))
jobs = [
  ('item1-money-1440x900', 'boards/MN-D.png', 'shots/before-money-1440x900.png', 'shots/after-money-1440x900.png'),
  ('item1-money-1180x820', 'boards/MN-IL.png', 'shots/before-money-1180x820.png', 'shots/after-money-1180x820.png'),
  ('item1-money-820x1180', None, 'shots/before-money-820x1180.png', 'shots/after-money-820x1180.png'),
  ('item1-2-money-390x844', 'boards/MN7.png', 'shots/before-money-390x844.png', 'shots/after-money-390x844.png'),
  ('item3-plan-1440x900', 'boards/YP1-D.png', 'shots/before-plan-1440x900.png', 'shots/after-plan-1440x900.png'),
]
for name, board, b, a in jobs:
    cols = [('BOARD ' + (os.path.basename(board)[:-4] if board else '(no board at this size)'), fit(board) if board else Image.new('RGB', (300, H), (30, 30, 30))),
            ('BUILT before (neu-preview)', fit(b)), ('BUILT after (neu-money-r2)', fit(a))]
    W = sum(c[1].width for c in cols) + 20 * (len(cols) + 1)
    out = Image.new('RGB', (W, H + 50), (16, 16, 16)); d = ImageDraw.Draw(out); x = 20
    for label, im in cols:
        d.text((x, 14), label, fill=(240, 240, 240)); out.paste(im, (x, 40)); x += im.width + 20
    out.save('composite-' + name + '.png'); print(name, out.size)

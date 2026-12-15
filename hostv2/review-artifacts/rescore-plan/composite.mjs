// BOARD | BUILT labeled composites (same viewport, dark only: the canvas draws dark, there is no light board). usage: OUT=<dir> node composite.mjs
// Boards come from renderBoards.mjs as board-<id>.png; built shots from capture.mjs. Both are cropped to the same pixel size and labeled.
import { chromium } from '@playwright/test';
import fs from 'node:fs'; import path from 'node:path';
import { compose } from './capture.mjs';
const OUT = process.env.OUT;
const PAIRS = [['YP1-D', 'plan-dark-D'], ['YP1-IL', 'plan-dark-IL'], ['YP1-IP', 'plan-dark-IP'], ['YP1', 'plan-dark-P'], ['YP1', 'plan-dark-P360'], ['NV1-D', 'rail-dark-D'], ['NV1-IL', 'rail-dark-IL'], ['CL-D', 'cal-dark-D'], ['CL-IL', 'cal-dark-IL'], ['CalMonth', 'cal-dark-P'],
  ['SD1', 'plate-Brunch-dark-D-Messages'], ['MN5', 'plate-Brunch-dark-D-Split'], ['TA3', 'plate-Brunch-dark-D-Ifitrains'], ['FM1', 'plate-Brunch-dark-D-Family'], ['CO1', 'plate-Brunch-dark-D-Cohosts'], ['NV5', 'plate-Brunch-dark-D-Settings'], ['DY1', 'plate-CouplesTrip-dark-D-Yourdays']];
const b = await chromium.launch();
for (const [id, built] of PAIRS) { const bf = path.join(OUT, 'board-' + id + '.png'), uf = path.join(OUT, built + '.png');
  if (fs.existsSync(bf) && fs.existsSync(uf)) await compose(b, bf, uf, 'BOARD ' + id, 'BUILT ' + built + ' (neu-preview)', path.join(OUT, `sidebyside-board-${id}-${built}.png`)); else console.log('missing', id, built); }
await b.close();

// ─── A GUEST PHOTO IS SHRUNK ON THE PHONE (owner, 12/30/2026) ────────────────
// The server has 512 MB and keeps a photo at MAX_EDGE on its long side, so the
// phone sends no more pixels than that. A photo already that small, or one the
// browser can't open (HEIC), goes as it is and the server answers as before.
import fs from 'fs';
import path from 'path';
import { shrinkForUpload, UPLOAD_MAX_SIDE } from '../receiptPhoto';

const jpeg = (type = 'image/jpeg') => new Blob(['original'], { type });
let drawn;

beforeEach(() => {
  drawn = null;
  global.createImageBitmap = jest.fn(async () => ({ width: 8064, height: 6048, close: jest.fn() }));
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ fillRect: jest.fn(), drawImage: jest.fn() }));
  HTMLCanvasElement.prototype.toBlob = function toBlob(cb, type) {
    drawn = { width: this.width, height: this.height };
    cb(new Blob(['small'], { type }));
  };
});
afterEach(() => { jest.restoreAllMocks(); delete global.createImageBitmap; delete HTMLCanvasElement.prototype.toBlob; });

test('the side the phone sends is the side the server keeps', () => {
  const server = fs.readFileSync(path.join(__dirname, '../../../backend/app/routers/guest_photos.py'), 'utf8');
  expect(UPLOAD_MAX_SIDE).toBe(Number(server.match(/^MAX_EDGE = (\d+)/m)[1]));
});

test.each(['image/jpeg', 'image/png', 'image/webp'])('a large %s is sent at that side, as a JPEG, upright', async (type) => {
  const file = jpeg(type);
  const out = await shrinkForUpload(file);
  expect(out).not.toBe(file);
  expect(out.type).toBe('image/jpeg');
  expect(Math.max(drawn.width, drawn.height)).toBe(UPLOAD_MAX_SIDE);
  expect(drawn.width / drawn.height).toBeCloseTo(8064 / 6048, 2);
  expect(global.createImageBitmap).toHaveBeenCalledWith(file, { imageOrientation: 'from-image' });
});

test('a photo already small enough goes as it is', async () => {
  global.createImageBitmap = jest.fn(async () => ({ width: UPLOAD_MAX_SIDE, height: 900, close: jest.fn() }));
  const file = jpeg();
  expect(await shrinkForUpload(file)).toBe(file);
});

test('HEIC is not converted: the server still answers for it', async () => {
  const file = jpeg('image/heic');
  expect(await shrinkForUpload(file)).toBe(file);
  expect(global.createImageBitmap).not.toHaveBeenCalled();
});

test('a photo the browser cannot open goes as it is', async () => {
  global.createImageBitmap = jest.fn(async () => { throw new Error('bad'); });
  const file = jpeg();
  expect(await shrinkForUpload(file)).toBe(file);
});

test('a browser with no bitmap decoder sends the file as it is', async () => {
  delete global.createImageBitmap;
  const file = jpeg();
  expect(await shrinkForUpload(file)).toBe(file);
});

test('the guest upload sends the shrunk photo', async () => {
  process.env.REACT_APP_API_BASE_URL = 'https://e2e-mock.invalid';
  let mod;
  jest.isolateModules(() => { mod = require('../api/guestPhotos'); });
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ ok: true }) }));
  const file = jpeg('image/png');
  await mod.uploadGuestPhoto('abcdefghij1234567890xy', { guestKey: 'k', name: 'Jordan', file });
  const [, init] = global.fetch.mock.calls[0];
  expect(init.body).not.toBe(file);
  expect(init.headers['Content-Type']).toBe('image/jpeg');
  delete global.fetch; delete process.env.REACT_APP_API_BASE_URL;
});

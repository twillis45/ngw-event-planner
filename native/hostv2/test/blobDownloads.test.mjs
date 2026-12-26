import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installBlobDownloads } from '../runtime/blobDownloads.mjs';

function fakeWindow() {
  let n = 0; const clicks = [];
  class A { click() { clicks.push(this.href); } }
  return { clicks, A, win: { URL: { createObjectURL: () => 'blob:' + (++n), revokeObjectURL() {} }, HTMLAnchorElement: A } };
}

test('a blob download is saved even though the URL is revoked on the next line', async () => {
  const { win, A, clicks } = fakeWindow(); const saved = [];
  installBlobDownloads(win, (name, blob) => { saved.push([name, blob]); }, assert.fail);
  const a = new A(); const blob = { id: 1 };
  a.href = win.URL.createObjectURL(blob); a.download = 'my/events.json'; a.click(); win.URL.revokeObjectURL(a.href);
  await null;
  assert.deepEqual(saved, [['my-events.json', blob]]);
  assert.deepEqual(clicks, []);
});

test('other links click as before; a closed share sheet is silent, a failure is said', async () => {
  const { win, A, clicks } = fakeWindow(); const errors = []; let message = 'Share canceled';
  installBlobDownloads(win, async () => { throw new Error(message); }, (e) => errors.push(e.message));
  const plain = new A(); plain.href = 'https://example.test'; plain.click();
  assert.deepEqual(clicks, ['https://example.test']);
  const go = async () => { const a = new A(); a.href = win.URL.createObjectURL({}); a.download = 'x.ics'; a.click(); await new Promise((r) => setTimeout(r)); };
  await go(); assert.deepEqual(errors, []);
  message = 'disk full'; await go(); assert.deepEqual(errors, ['disk full']);
});

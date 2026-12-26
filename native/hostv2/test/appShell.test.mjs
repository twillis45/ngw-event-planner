import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// One app identifier across the Xcode project, Capacitor and the auth callback
// (owner decision, November 6, 2026), and a shell that ships its own assets.
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ID = 'com.noguessworksystems.events';

test('bundled assets, never a remote site', () => {
  const config = JSON.parse(read('capacitor.config.json'));
  assert.equal(config.appId, ID);
  assert.equal(config.webDir, 'www');
  assert.equal(config.server, undefined);
});

test('every iOS file and the auth callback default use the same identifier', () => {
  assert.ok(read('ios/App/App/Info.plist').includes(`<string>${ID}</string>`));
  for (const f of ['runtime/bootstrap.js', 'vite.config.mjs']) assert.ok(read(f).includes(`'${ID}://auth-callback'`), f);
  const ids = read('ios/App/App.xcodeproj/project.pbxproj').match(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g) || [];
  assert.ok(ids.length >= 2);
  for (const line of ids) assert.equal(line, `PRODUCT_BUNDLE_IDENTIFIER = ${ID};`);
});

test('the iOS build is defined as the no-sales build, and the web build is not', () => {
  assert.match(read('vite.config.mjs'), /'globalThis\.__NGW_IOS_APP__'\] = 'true'/);
  assert.match(read('../../hostv2/vite.config.js'), /'globalThis\.__NGW_IOS_APP__': 'false'/);
});

test('the receipt photo input can open the camera without crashing', () => {
  assert.ok(read('ios/App/App/Info.plist').includes('NSCameraUsageDescription'));
});

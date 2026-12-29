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

// The iOS floor is 17.0 (owner, 12/28/2026). Xcode, Swift Package Manager and
// the web bundle's syntax target must say the same floor.
test('the iOS floor is 17 in the project, the package and the web bundle', () => {
  const floors = read('ios/App/App.xcodeproj/project.pbxproj').match(/IPHONEOS_DEPLOYMENT_TARGET = [^;]+;/g) || [];
  assert.equal(floors.length, 4);
  for (const line of floors) assert.equal(line, 'IPHONEOS_DEPLOYMENT_TARGET = 17.0;');
  assert.match(read('ios/App/CapApp-SPM/Package.swift'), /platforms: \[\.iOS\(\.v17\)\],/);
  assert.match(read('vite.config.mjs'), /config\.build = \{[^}]*\btarget: 'safari17'/);
});

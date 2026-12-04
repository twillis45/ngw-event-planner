// hostv4's Your invite frames ../hostv2/?invite-preview=<plan id> (owner,
// 11/26/2026: "start the invite preview"). That address renders the guest's own
// InviteV2 with `preview` (nothing fetched, sent, counted or stored) for a plan
// saved in THIS browser's plan list, the one both shells write.
//
// HONEST LIMIT: reads main.jsx as text; the browser render is in the PR record.
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const main = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/main.jsx'), 'utf8');

test('?invite-preview reads the plan list and renders InviteV2 in preview mode', () => {
  expect(main).toMatch(/get\('invite-preview'\)/);
  expect(main).toMatch(/ngw-hostv2-custom-events/);
  expect(main).toMatch(/<m\.default code=\{[^}]+\} preview=\{plan\} previewPhotoUrl=\{url\} \/>/);
});
// Owner report 12/1/2026: the preview showed her initial where her photo
// belongs. It reads the one version the photo row saves (ngw-profile.hostPhoto)
// and fetches it as her own photo, as the row does. The browser render is
// e2e/theInvitePreviewShowsHerPhoto.spec.mjs.
test('the preview wears her photo from the same place the photo row saves it', () => {
  expect(main).toMatch(/localStorage\.getItem\('ngw-profile'\)\)\s*\|\|\s*\{\}\)\.hostPhoto/);
  expect(main).toMatch(/useMyHostPhoto\(version\)/);
  expect(main).toMatch(/e\.key === 'ngw-profile'/);
});
test('a plan not in this browser says so, never a blank page', () => {
  expect(main).toMatch(/That plan isn’t saved in this browser/);
});
// Owner screenshot 12/2/2026: a plan open in front of her, but not created in
// this browser, read "That plan isn’t saved in this browser". The framing page
// hands over the open plan; the saved list is the fallback. The browser render
// is e2e/theInvitePreviewShowsThePlanThatIsOpen.spec.mjs.
test('the frame takes the plan the framing page has open, then the saved list', () => {
  const kit = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/guestsKit/InvitePreview.jsx'), 'utf8');
  expect(kit).toMatch(/window\.__ngwInvitePreviewPlans[^\n]*\[String\(ev\.id\)\] = ev/);
  expect(main).toMatch(/window\.parent\.__ngwInvitePreviewPlans/);
  expect(main).toMatch(/planFromTheFramingPage\(invitePreviewId\) \|\| planInThisBrowser\(invitePreviewId\)/);
});

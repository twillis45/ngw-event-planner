// ONE LIST OF THE PARTS engineStepFor ANSWERS (audit 12/17/2026). The hero
// (HostShellV2 heroWorkKey) kept its own hand list of these parts; a part added
// to engineStepFor then never named the hero's work. The list lives beside
// engineStepFor and this test fails when the two drift apart.
import fs from 'fs';
import path from 'path';
import { ENGINE_STEP_PARTS, ENGINE_STEP_PARTS_NO_PAGE } from '../partPaths';

const src = fs.readFileSync(path.join(__dirname, '..', 'partPaths.js'), 'utf8');
const body = src.slice(src.indexOf('export function engineStepFor('), src.indexOf('// ─── THE CALL BUTTON READS AS A SENTENCE'));
const answered = [...new Set([...body.matchAll(/part === '(\w+)'/g)].map((m) => m[1]))].sort();

describe('the parts engineStepFor answers have one list', () => {
  test('every part engineStepFor answers is listed, and every listed part is answered', () => {
    expect([...ENGINE_STEP_PARTS, ...ENGINE_STEP_PARTS_NO_PAGE].sort()).toEqual(answered);
  });
  test("'after' answers engineStepFor but has no shell page path, so the hero loop skips it", () => {
    expect(ENGINE_STEP_PARTS).not.toContain('after');
    expect(ENGINE_STEP_PARTS_NO_PAGE).toEqual(['after']);
  });
  test('the hero reads this list, not a copy', () => {
    const shell = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'hostv2', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(shell).toMatch(/of ENGINE_STEP_PARTS\)/);
    expect(shell).not.toMatch(/\['food', 'venue', 'vendors', 'calls'/);
  });
});

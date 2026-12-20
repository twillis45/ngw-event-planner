// ─── WHAT WENT OUT AS TOKENS + HOLD TO SEND (canvas SD4, SD2; owner's list item 6, the sending half) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
const STYLES = read('styles.css');
const RECORD = read('InviteSentRecord.jsx');
const LIST = read('InviteToTheList.jsx');
const HOLD = read('HoldToSend.jsx');
const MODE = read('neuMode.js');
const part = NEU.slice(NEU.indexOf('WHAT WENT OUT AS TOKENS'));

describe('what went out: each guest is a pressed-in token with a green done light', () => {
  it('the record marks each row and carries a light; both are hidden off the flag', () => {
    expect(RECORD).toContain('className="neu-sent-tok"');
    expect(RECORD).toContain('neu-sent-led');
    expect(STYLES).toContain('.neu-sent-led, .neu-sendhold-fill, .neu-sendhold-hint{display:none}');
  });
  it('pressed in, green light, ink words, no gradient', () => {
    expect(part).toContain('li.neu-sent-tok{');
    expect(part).toContain('box-shadow:var(--neu-press)');
    expect(part).toContain('background:var(--neu-status-done)');
    expect(part).not.toMatch(/gradient\(/);
  });
});

describe('hold to send: the invite Send key holds 600 ms under the flag only', () => {
  it('600 ms, then the caller’s own handler', () => {
    expect(MODE).toContain('export const SEND_HOLD_MS = 600;');
    expect(HOLD).toContain('holdProgress(t - start.current, SEND_HOLD_MS)');
    expect(HOLD).toContain('sendRef.current()');
  });
  it('a tap shows the hint; keyboard and assistive activation still send', () => {
    expect(HOLD).toContain("'Hold to send'");
    expect(HOLD).toContain('e.detail === 0');
  });
  it('off the flag the plain button is unchanged', () => {
    expect(LIST).toContain('data-invite-email-go disabled={disabled} onClick={run}');
    expect(LIST).toContain('neuOn(');
  });
  it('reduced motion keeps the hold and drops the fill', () => {
    expect(part).toContain('@media (prefers-reduced-motion:reduce){ [data-neu] .neu-sendhold-fill{ display:none; } }');
  });
});

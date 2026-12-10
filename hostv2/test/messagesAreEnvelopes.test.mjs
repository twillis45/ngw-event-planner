// ─── MESSAGES ARE ENVELOPES (canvas SD1; owner's list item 6, invite and sending) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const SHEET = fs.readFileSync(path.join(__dirname, '..', 'src', 'MessagesSheet.jsx'), 'utf8');

describe('each message is an envelope; its status is ink words with the status light', () => {
  it('the status carries its tone as data, and words stay ink', () => {
    expect(SHEET).toContain("<div data-message-status data-tone={e.tone || 'muted'} style={{");
    expect(NEU).toContain('[data-neu][data-neu] [data-message-status]{ color:var(--neu-c-ink2) !important;');
    expect(NEU).toContain('[data-neu] [data-message-status][data-tone="warn"]::before{ background:var(--neu-status-needs); }');
  });
  it('raised waits on you; sent is pressed in; no new gradient', () => {
    const part = NEU.slice(NEU.indexOf('MESSAGES ARE ENVELOPES'));
    expect(part).toContain(':has([data-message-status][data-tone="ok"])');
    expect(part).not.toMatch(/gradient\(/);
  });
});

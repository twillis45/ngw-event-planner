// ─── THE LIVE DAY IS THE DIAL (canvas TD5; owner 12/9/2026 9:26 PM "canvas parity in preview") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const DAY = read('DayPage.jsx');
const DIAL = read('NeuDayDial.jsx');
const NEU = read('neu.css');

describe('the live day, behind ?neu=1, is TD5', () => {
  it('only once the doors are open and a moment is on, behind the flag', () => {
    expect(DAY).toContain('const neuLive = neuDay && !!liveDay && !!doorsOpen && !!nowCue && !dayAllDone;');
    expect(DAY).toContain('{neuLive && neuLiveEl()}');
  });
  it('the dial sits still on the moment that is on; Done is the now card’s own write', () => {
    expect(DAY).toContain('<NeuDayDial ros={ros} dayIdx={nowIdx} setDayIdx={() => {}}');
    expect(DAY).toContain('nowMin={nowMin} minsOf={cueMins} live still fmt12h={fmt12h} />');
    expect(DAY).toContain("patchEvent({ rosDone: { ...(event.rosDone || {}), [nowCue.id]: true } }, null);");
    expect(DIAL).toContain("{!still && <div className=\"neu-dial-turn\">");
  });
  it('no second now card; the next two moments; the rest folds under More for today', () => {
    expect(DAY).toContain(') : nowCue && !neuLive && (');
    expect(DAY).toContain('cuesAfterNow.slice(0, 2).map(');
    expect(DAY).toContain('{cuesAfterNow.length > 0 && !neuShut && (');
    expect(DAY).toContain('if (neuShut) return null;');
    expect(DAY).toContain("{neuMore ? 'Less' : 'More for today'}");
  });
  it('the Done key is the lit key; styles behind the flag, tokens only', () => {
    expect(NEU).toContain('[data-neu] .neu-live-done:not(.soft):not(:disabled)::after{');
    expect(NEU).toContain('[data-neu] .neu-live-done:not(.soft):not(:disabled)::before{');
    const sect = NEU.slice(NEU.indexOf('── THE LIVE DAY IS THE DIAL'));
    expect(sect).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});

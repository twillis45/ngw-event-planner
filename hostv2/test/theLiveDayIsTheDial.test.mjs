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
    expect(DAY).toContain('{neuLiveEl()}');   // now inside the stage (neuLive only: if (!neuLive) return the plain head), canvas TD5-D/IL/IP
  });
  it('the dial opens on the moment that is on and turns to look; Done is the now card’s own write', () => {
    expect(DAY).toContain('<NeuDayDial ros={ros} dayIdx={shown} setDayIdx={setLiveIdx}');
    expect(DAY).toContain('Back to now</button>');   // it turns to look (owner 9:50 PM); Done still acts on the moment that is on
    expect(DAY).toContain("patchEvent({ rosDone: { ...(event.rosDone || {}), [nowCue.id]: true } }, null);");
  });
  it('no second now card; the next two moments; the rest folds under More for today', () => {
    expect(DAY).toContain(') : nowCue && !neuLive && (');
    expect(DAY).toContain('cuesAfterNow.slice(0, 2).map(');
    expect(DAY).toContain('{cuesAfterNow.length > 0 && !neuShut && (');
    expect(DAY).toContain('if (neuShut) return null;');
    expect(DAY).toContain("{neuMore ? 'Less' : 'More for today'}");
  });
  // Expectation changed 1/1/2027, approved: CHECKS-batch9.md 3.8 (one count on The Day; each late row still says by how much).
  it('behind (TD6): a late row says by how much, from the clock and the run of show; no second count', () => {
    expect(DAY).toContain("if (d < 0) return { late: true, t: 'Behind · '");
    expect(DAY).not.toContain('neu-live-behind');
    expect(NEU).not.toContain('neu-live-behind');
  });
  it('all clear (TD7): the dial full, the thank-you, Walk it again and On to After (the After tab’s own move)', () => {
    expect(DAY).toContain("const neuClear = neuDay && !!liveDay && !!dayAllDone && Array.isArray(ros) && ros.length > 1;");
    expect(DAY).toContain('{dayAllDone && neuClear ? null : dayAllDone ? (');
    expect(DAY).toContain('data-neu-walk-again onClick={() => setLiveIdx(0)}>Walk it again</button>');
    expect(DAY).toContain('data-neu-on-to-after onClick={goAfter}>On to After</button>');
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8')).toContain("goAfter: () => { setStage('after'); setSheet(null); },");
  });
  it('the morning (TD4): chips, weather, Before guests arrive and up first; the rest waits under More for today', () => {
    expect(DAY).toContain('const neuMorning = neuDay && !!liveDay && !doorsOpen && !dayAllDone;');
    expect(DAY).toContain('const neuShut = (neuLive || neuMorning) && !neuMore;');
    expect(DAY).toContain('{(!foldDay || pathLitsTheList) && !neuShut && dayPathEl}');
    expect(DAY).toContain('{dayWhispers.length > 0 && !(neuLive && !neuMore) && !neuMorningPage && (');
  });
  it('as it ran (TD11): moments checked off lead; one lit key to After; nothing claimed that was not checked', () => {
    expect(DAY).toContain('const neuPast = neuDay && !!isPast && Array.isArray(ros) && ros.filter(Boolean).length > 1;');
    expect(DAY).toContain("{ran === n ? 'Every moment ran. After is waiting when you are.' :");
    expect(DAY).toContain('data-neu-how-it-landed onClick={goAfter}>How it landed</button>');
  });
  it('the Done key is the lit key; styles behind the flag, tokens only', () => {
    expect(NEU).toContain('[data-neu] .neu-live-done:not(.soft):not(:disabled)::after{');
    expect(NEU).toContain('[data-neu] .neu-live-done:not(.soft):not(:disabled)::before{');
    const sect = NEU.slice(NEU.indexOf('── THE LIVE DAY IS THE DIAL'));
    expect(sect).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});

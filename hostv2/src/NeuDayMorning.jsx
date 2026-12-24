// THE DAY, THE MORNING (canvas TD4 "The Day · morning"; owner 12/16/2026 "go for the rebuild of the morning screen").
// Before the doors the page is the board's: the clock and what is up first in the head (doors time and the round
// More for today key beside it), the handled chips, the weather card, "Before guests arrive" as one row per check,
// and the ONE lit key at the foot. Everything here is drawn from what DayPage hands in: the rows, their count and
// the key's words come from the same lists the rest of the day reads (lib/dayOfEdits dayOfList, the now cue), so the
// count is the rows' own and nothing is derived twice. The weather card is the weather's one home on this page.
import { useLayoutEffect, useRef } from 'react';
import { Glyph } from './glyphs';

export default function NeuDayMorning({ eyebrow, clock, doors, chips, weather, label, rows, onRow, firstWords, firstSub, onFirst, moreOpen, onMore }) {
  const done = rows.filter((r) => r.done).length;
  // THE LIT KEY IS PINNED OVER THE ROWS, SO A ROW REACHED WITH TAB MUST SCROLL CLEAR OF IT (WCAG 2.4.11; theMorningIsRebuilt, 14 cells: at 390 the third row's
  // ring sat under the key). What the key covers is its height, its gap above the edge and the page's own bottom padding (a sticky edge is measured from
  // inside it): CSS cannot know the height (the words wrap), so the foot publishes the sum as --neu-mo-covered on the page and the rows' scroll-margin-bottom
  // reads it (neu-day-morning.css).
  const root = useRef(null), foot = useRef(null);
  useLayoutEffect(() => {
    const f = foot.current, r = root.current;
    if (!f || !r) return undefined;
    let sc = f.parentElement;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const put = () => r.style.setProperty('--neu-mo-covered', (f.offsetHeight + parseFloat(getComputedStyle(f).bottom || 0) + (sc ? parseFloat(getComputedStyle(sc).paddingBottom || 0) : 0)) + 'px');
    put();
    if (typeof ResizeObserver === 'undefined') return () => r.style.removeProperty('--neu-mo-covered');
    const ro = new ResizeObserver(put);
    ro.observe(f);
    if (sc) ro.observe(sc);
    return () => { ro.disconnect(); r.style.removeProperty('--neu-mo-covered'); };
  }, [firstWords, firstSub]);
  return (
    <div className="neu-mo" data-neu-morning ref={root}>
      <header className="neu-mo-head">
        <div className="neu-mo-when">
          <span className="neu-mo-eyebrow">{eyebrow}</span>
          <span className="neu-mo-clock" data-neu-morning-clock>{clock}</span>
        </div>
        <div className="neu-mo-aside">
          {doors ? <span className="neu-mo-doors">doors {doors}</span> : null}
          <button type="button" className="neu-mo-more" data-neu-live-more aria-label="More for today" aria-expanded={moreOpen} onClick={onMore}>
            <Glyph name="more" size={18} />
          </button>
        </div>
      </header>
      {chips.length > 0 && (
        <div className="neu-mo-chips" data-neu-day-chips>
          {chips.map((w) => <span key={w} className="neu-mo-chip"><i className="neu-light is-done" aria-hidden="true" />{w}</span>)}
        </div>
      )}
      {weather}
      {rows.length > 0 && (
        <section className="neu-mo-list" data-neu-day-list aria-label={label}>
          <div className="neu-mo-lh">
            <h3 className="neu-mo-lt">{label}</h3>
            <span className="neu-mo-lc" data-neu-day-lc>{done} of {rows.length}</span>
          </div>
          <div className="neu-mo-rows">
            {rows.map((r) => (
              <button key={r.key} type="button" className={'neu-mo-row' + (r.done ? ' is-got' : '')} data-dayof-item={r.key} title={r.title || undefined}
                aria-pressed={r.done} onClick={() => onRow(r)}>
                <i className={'neu-light ' + (r.done ? 'is-done' : 'is-open')} aria-hidden="true" />
                <span className="neu-mo-row-t">{r.label}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {firstWords && (
        <div className="neu-mo-foot" ref={foot}>
          <button type="button" id="ros-now" className="neu-key is-lit is-big neu-day-first" data-neu-up-first onClick={onFirst}>
            <i className="neu-light is-now" aria-hidden="true" />
            <span className="neu-day-first-t"><b>{firstWords}</b><small>{firstSub}</small></span>
          </button>
        </div>
      )}
    </div>
  );
}

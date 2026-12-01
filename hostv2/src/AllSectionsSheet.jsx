// ─── ALL SECTIONS (Wave 1 leftovers; owner, 12/1/2026) ──────────────────────
// The body of the `sections` sheet, in the shared frame. The guaranteed,
// labeled door to every surface (host friction audit #1): a directory only,
// built from lib/sectionDirectory (the one list the rail also reads), so it
// holds no event data. The tall iPad and the phone's pill open it as the index
// (owner rulings, 11/22 and 11/23/2026): the search field, the doors as flat
// tiles, "Feeling stuck?" beside Ask, and the pass at the foot. Elsewhere below
// the rail it is the same doors as rows with their line. Approved renders:
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS (the tiles lose their
// border and wear the Your plan panel fill, UX_12 §3).
import { sectionIcon } from './sectionIcons';
import './shellLists.css';

export default function AllSectionsSheet({ groups, index, go, onSearch, passNote, Hero }) {
  if (index) {
    const passRow = groups.flatMap((g) => g.rows).find((r) => r.k === 'pass');
    return (
      <div className="sl sl-index">
        <button type="button" className="tt-index-search" data-tt-index-search onClick={onSearch}>
          {sectionIcon('search')}<span>Search your plan</span>
        </button>
        {groups.map((g) => {
          const rows = g.rows.filter((r) => r.k !== 'pass').flatMap((r) => (r.k === 'ask' ? [r, { k: 'help', label: 'Feeling stuck?' }] : [r]));
          return rows.length ? (
            <div key={g.title} className="tt-index-g">
              <div className="shelf-label">{g.title}</div>
              <div className="tt-tiles">
                {rows.map((r) => (
                  <button key={r.k} type="button" className="tt-tile" data-door={r.k} onClick={() => go(r.k)}>
                    {sectionIcon(r.k)}<span>{r.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null;
        })}
        {passRow && (
          <button type="button" className="tt-index-pass" data-door="pass" onClick={() => go('pass')}>
            {sectionIcon('pass')}<span className="tt-ip-l">{passRow.label}</span>
            <span className="tt-ip-r">{passNote()}<span className="chev" aria-hidden="true">›</span></span>
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="sl">
      {/* The star is the count of doors, a real number from the same groups
          the list renders: conditional groups drop out when the plan lacks them. */}
      <Hero eyebrow="Places to go" star={String(groups.reduce((n, g) => n + g.rows.length, 0))} tone="ink"
        sub="Every part of your plan, in one place — tap any to open it." />
      {groups.map((g) => g.rows.length ? (
        <div key={g.title}>
          <h3 className="sl-gt">{g.title}</h3>
          <div className="sl-panel">
            {/* No data-door on these rows: it marks the index's tiles, whose one
                span is the label. A row's span holds its line too, so a reader of
                [data-door] > span (theNumbersAgree) took every row three times. */}
            {g.rows.map((r) => (
              <button key={r.k} type="button" className="later-row sec-row sl-row" onClick={() => go(r.k)}>
                {/* The rail's mark, one glyph per door at every width. */}
                {sectionIcon(r.k)}
                <span className="f-main">
                  <span className="f-name">{r.label}</span>
                  <span className="v-meta">{r.sub}</span>
                </span>
                <span className="chev" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </div>
      ) : null)}
    </div>
  );
}

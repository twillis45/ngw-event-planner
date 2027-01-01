// ─── AN OLD LINK TO A CALLED-OFF PLAN (audit batch 4; words approved 1/1/2027) ───
// One card for the guest, family, helper and vendor pages: the name, the line,
// and nothing to answer. The invite's own type and paper.
export default function GuestOff({ surface, name, head, children, style, tone = '' }) {
  return (
    <div className="stagewrap vb2-stage">
      <div className="app" style={style}><div className="content vb2-content">
        <section className={'inv2 vb2 ' + tone} data-surface={surface} data-called-off>
          <div className="inv2-sheet">
            <h1 className="inv2-name lp-display">{name}</h1>
            <p className="inv2-fine vb2-when"><b>{head}</b></p>
            {children}
          </div>
        </section>
      </div></div>
    </div>
  );
}

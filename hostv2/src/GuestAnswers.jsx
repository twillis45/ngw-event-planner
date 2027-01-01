// The adults-only warning and the optional age groups (wave 3 batch 6: 3.s4, 4.J1). One component, both looks.
import { useState } from 'react';
import { adultsOnlyConflict, AGE_GROUPS, ageCount, ageGroupEdit, ageGroupsOver } from '@app/lib/guestAnswers';

export function AdultsOnlyWarning({ event, apply }) {
  const c = adultsOnlyConflict(event);
  if (!c) return null;
  return (
    <div data-adults-only-conflict>
      <p className="grounding" role="status">{c.text}</p>
      <div className="chips">
        {c.fixes.map((f) => <button key={f.label} type="button" className="chip" onClick={() => { const ed = f.edit(); apply(ed); }}>{f.label}</button>)}
      </div>
    </div>
  );
}

export function AgeGroups({ event, apply }) {
  const [open, setOpen] = useState(false);
  const over = ageGroupsOver(event);
  const any = AGE_GROUPS.some(([k]) => ageCount(event, k));
  return (
    <div data-age-groups>
      <button type="button" className="chip" aria-expanded={open} onClick={() => setOpen((o) => !o)}>Any ages to plan for?</button>
      {(open || any) && (<>
        <p className="grounding">Skip this if you’re not sure.</p>
        {AGE_GROUPS.map(([k, label]) => (
          <div key={k} className="chips" role="group" aria-label={label}>
            <span className="of">{label}</span>
            <button type="button" className="mini" aria-label={'Fewer: ' + label} onClick={() => apply(ageGroupEdit(event, k, ageCount(event, k) - 1))}>−</button>
            <span className="step-val">{ageCount(event, k)}</span>
            <button type="button" className="mini" aria-label={'More: ' + label} onClick={() => apply(ageGroupEdit(event, k, ageCount(event, k) + 1))}>+</button>
          </div>
        ))}
      </>)}
      {over && <p className="grounding" role="alert">{over}</p>}
    </div>
  );
}

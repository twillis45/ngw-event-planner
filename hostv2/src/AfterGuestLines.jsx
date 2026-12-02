// GUESTS WAITING ON THE HOST AFTER THE DAY (owner rulings A and B, 11/16/2026).
// One renderer for the Plan board and After: her own plan lands on After once
// its day is past (cohesion batch E), so the lines must be where she lands, not
// only on the board. Moved out of HostShellV2.jsx unchanged (Wave 3, 12/1/2026);
// the board and After both render this one component.
import { photosWaitingLine, questionsWaitingLine } from '@app/lib/guestInbox';

export default function AfterGuestLines({ guestPhotoList, guestQuestionsWaiting, setSheet }) {
  return (photosWaitingLine(guestPhotoList) || questionsWaitingLine(guestQuestionsWaiting)) ? (
    <section data-after-guest-lines aria-label="Waiting on you from guests" style={{ marginTop: 'var(--sp-3)', padding: 'var(--sp-3)', border: '1px solid var(--line-soft)', borderRadius: 'var(--r-md)', minWidth: 0 }}>
      {photosWaitingLine(guestPhotoList) && (
        <button className="mini rowlink" data-after-photos style={{ display: 'block', color: 'var(--warn)', textAlign: 'left', whiteSpace: 'normal' }}
          onClick={() => setSheet({ kind: 'guests', focus: 'photos' })}>{photosWaitingLine(guestPhotoList)}</button>
      )}
      {questionsWaitingLine(guestQuestionsWaiting) && (
        <button className="mini rowlink" data-after-questions style={{ display: 'block', marginTop: photosWaitingLine(guestPhotoList) ? 'var(--sp-2)' : 0, color: 'var(--warn)', textAlign: 'left', whiteSpace: 'normal' }}
          onClick={() => setSheet({ kind: 'guests', focus: 'questions' })}>{questionsWaitingLine(guestQuestionsWaiting)}</button>
      )}
    </section>
  ) : null;
}

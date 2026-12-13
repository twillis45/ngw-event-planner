// "Photo kept" on a saved receipt's card in Your money (depth look, RP8b; reviewers 12/13/2026). Every leader keeps the receipt
// image visible on the saved record; this is the mark, and one tap opens the same viewer the sheet uses. The photo's link is
// asked for only on that tap, so showing the card never touches the photo.
import { useState } from 'react';
import PhotoViewer from './PhotoViewer.jsx';
import { receiptPhotoUrl } from '@app/lib/receiptPhotoKeep';

export default function ReceiptCardPhoto({ eventId, path }) {
  const [url, setUrl] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);
  const show = () => {
    setErr('');
    return receiptPhotoUrl(eventId, path).then((u) => { setUrl(u.url); setOpen(true); }, (e) => setErr(e.message || 'We couldn’t open the photo. Try again.'));
  };
  return (
    <>
      <button type="button" className="mini neu-rc-photo" data-neu-rc-photo aria-label="Photo kept. View the receipt photo" onClick={show}>Photo kept</button>
      {err ? <p className="rc-sub" role="alert">{err}</p> : null}
      {open && url ? (
        <PhotoViewer photos={[{ id: path, url }]} index={0} onIndex={() => {}} onClose={() => setOpen(false)}
          label={() => 'Receipt photo'} onExpired={() => show()} />
      ) : null}
    </>
  );
}

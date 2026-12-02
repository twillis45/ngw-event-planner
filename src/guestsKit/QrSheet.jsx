// THE GUEST QR, IN THE KIT (Wave 2 group D, ?parts=new). Guests scan it to
// reply: the image of the checked reply link, the host's tag under it when she
// turned one on, "Save image", and "Share the link instead". Nothing is sent
// from here: saving is a download and sharing opens the phone's own share
// sheet. The vendor's QR (a brief, from People you're hiring) is not this one
// and stays on hostv2's sheet.
import Sheet from './Sheet.jsx';

const fileName = (name) => (String(name || 'event').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'event') + '-rsvp-qr.png';

/**
 * @param {object} p
 * @param {object} p.ev         the plan (its name and hashtag)
 * @param {string} p.dataUrl    the QR image of the checked reply link
 * @param {Function} p.onShare  share the link instead (hostv2's share)
 * @param {Function} p.onDone   close
 */
export default function QrSheet({ ev, dataUrl, onShare, onDone }) {
  const tag = String((ev && ev.hashtag) || '').trim();
  return (
    <Sheet label="Scan to RSVP" onDone={onDone} data-qr-sheet>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>Scan to RSVP</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody">
      <p className="fine">Guests scan it to reply. No app, no account. Screenshot it for the group chat, print it on the invite, or tape it by the door.</p>
      {dataUrl ? (
        <div className="qrcard" data-qr-card>
          <img src={dataUrl} alt={'QR code for the ' + ((ev && ev.name) || 'event') + ' reply link'} />
          {tag && <div className="qrtag" data-qr-hashtag>{tag}</div>}
        </div>
      ) : <p className="fine warn" data-qr-missing>The code couldn’t be drawn. Share the link instead.</p>}
      <div className="grp">
        {dataUrl && <a className="row gk-go" data-qr-save href={dataUrl} download={fileName(ev && ev.name)}><span>Save image</span></a>}
        {onShare && <button className="row gk-go" data-qr-share onClick={onShare}><span>Share the link instead</span></button>}
      </div>
      </div>
    </Sheet>
  );
}

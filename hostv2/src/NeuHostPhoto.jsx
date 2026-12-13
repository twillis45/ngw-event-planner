// ─── THE HOST'S PHOTO IN THE DEPTH LOOK (canvas FB1 calm entry, FB2 atmosphere; ?neu=1) ──
// Her own photo (HostPhotoRow, profile.hostPhoto) fades into the top of the calm entry (FB1) and tints the Next step room
// at 16%, blurred 36px (FB2), never behind a word. One switch, on by default, kept on this device: on the calm entry
// and under Look & sound. No photo, no switch.
import { useEffect, useState, useCallback } from 'react';
import { useMyHostPhoto } from './HostPhotoRow.jsx';

export const PHOTO_PREF_KEY = 'ngw-neu-photo';
const EVT = 'ngw-neu-photo-pref';
const read = () => { try { return localStorage.getItem(PHOTO_PREF_KEY) !== '0'; } catch { return true; } };

/** { url, on, set }: url is null without a photo; on is the switch. */
export function useNeuPhoto(profile) {
  const url = useMyHostPhoto(profile && profile.hostPhoto);
  const [on, setOn] = useState(read);
  useEffect(() => {
    const f = () => setOn(read());
    window.addEventListener(EVT, f);
    return () => window.removeEventListener(EVT, f);
  }, []);
  const set = useCallback((v) => {
    try { localStorage.setItem(PHOTO_PREF_KEY, v ? '1' : '0'); } catch { /* fine */ }
    window.dispatchEvent(new Event(EVT));
  }, []);
  return { url, on, set };
}

/** The Photo switch (FB1 .fbsw): a pill with a carved track. */
export function PhotoSwitch({ on, onChange, className = '' }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Event photo" data-photo-switch className={'neu-photo-sw ' + className}
      onClick={() => onChange(!on)}>Photo<span className="tr" aria-hidden="true"><span className="kn" /></span></button>
  );
}

/** FB2: the photo as atmosphere under the plate, behind the page's words. */
export function NeuAtmosphere({ url }) {
  if (!url) return null;
  return <div className="neu-atmos" data-neu-atmosphere aria-hidden="true" style={{ backgroundImage: `url(${url})` }} />;
}

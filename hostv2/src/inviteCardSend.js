// ─── THE INVITATION PICTURE, MADE ONCE FOR EVERY SEND (owner report, 12/8/2026) ─
// The invite email leads with a picture of the host's chosen invite style
// (backend invite_email: it uses the picture only when the send names its
// version). Two sends reach a host: the Guests kit's send sheet and the old
// shell's list sheet. Only the old one drew a picture, in a closure of its own,
// so the sheet every host reaches sent the plain card and nobody said so. This
// is the ONE place a picture is drawn, uploaded and remembered; both ask here.
//
// inviteCardFor(ev, profile) resolves { ok:true, version } or { ok:false, error }
// (error in a host's words, lib/invitePicture); it never rejects and never
// returns a bare null, so a caller cannot send plain without knowing it did.
import { commApi } from '@app/lib/commApi';
import { inviteCardModel, inviteCardKey } from '@app/lib/inviteCard';
import { pictureFailureLine } from '@app/lib/invitePicture';
import { publicHostPhotoUrl } from '@app/lib/api/hostPhoto';
import { eventArtworkFile } from './eventPool.js';

// event id -> { key, p }: drawn and uploaded once per card (lib/inviteCard key).
// A failure is forgotten, so asking again is a real second try.
const made = new Map();

/** The model the page and the picture both read, with the shell's crest and her photo. */
export function inviteCardModelFor(ev, profile) {
  const model = inviteCardModel(ev);
  // The page's crest (InviteV2 markUrlFor): the event's artwork unless the host turned it off.
  const crestFile = ev.inviteCrest === 'off' ? null : eventArtworkFile(ev);
  if (crestFile) model.crest = import.meta.env.BASE_URL + crestFile;
  // Her photo (owner, 11/24/2026), by the public route the invite page reads;
  // its version is in the URL, so a changed photo is a new picture.
  const photoUrl = publicHostPhotoUrl(ev.rsvpCode || ev.id, (profile && profile.hostPhoto) || null);
  if (photoUrl) model.photo = photoUrl;
  return model;
}

export function inviteCardFor(ev, profile, deps = {}) {
  let key;
  let model;
  try { model = inviteCardModelFor(ev, profile); key = inviteCardKey(model); } catch (e) {
    return Promise.resolve({ ok: false, error: pictureFailureLine(e) });
  }
  const hit = made.get(ev.id);
  if (hit && hit.key === key) return hit.p;
  const draw = deps.draw || (async (m) => (await import('./inviteCardImage')).drawInviteCard(m));
  const upload = deps.upload || ((id, blob) => commApi.uploadInviteCard(id, blob));
  const p = (async () => {
    let blob;
    try { blob = await draw(model); } catch (e) { const d = new Error(String((e && e.message) || e)); d.drawFailed = true; throw d; }
    const out = await upload(ev.id, blob);
    if (!out || !out.version) throw new Error('invite card → 502');
    return { ok: true, version: out.version };
  })().catch((e) => { made.delete(ev.id); return { ok: false, error: pictureFailureLine(e) }; });
  made.set(ev.id, { key, p });
  return p;
}

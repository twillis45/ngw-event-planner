// ─── receiptPhotoKeep — keeping the photo with the receipt (owner, 12/8/2026) ──
//
// The shrunk JPEG (lib/receiptPhoto shrinkPhoto, about 1600px) goes to the server,
// which builds a new image from the pixels alone (no EXIF, no GPS) and keeps it in
// a private bucket. The receipt in the plan holds only the returned PATH
// (foodReceipts[].photo), never image bytes. A photo is shown through a signed URL
// the server hands out for five minutes, and only to people who can already read
// the plan. Every failure is one plain sentence that ends with the way on: the
// receipt saves without the photo. All three calls need a saved plan.
import { authHeaders } from './apiAuth';

const BASE = process.env.REACT_APP_API_BASE_URL;
const enc = encodeURIComponent;
const rest = ' The receipt will save without the photo.';

export function canKeepPhotos() { return !!BASE; }

async function reason(res, fallback) {
  const body = await res.json().catch(() => null);
  const said = body && typeof body.detail === 'string' ? body.detail : '';
  return said || fallback;
}

/** keepReceiptPhoto(eventId, blob, { signal }) → the kept path. Throws a host-readable Error. */
export async function keepReceiptPhoto(eventId, blob, { signal } = {}) {
  if (!BASE || !eventId) throw new Error('We couldn’t keep the photo here.' + rest);
  const headers = { ...(await authHeaders()), 'Content-Type': 'image/jpeg' };
  let res;
  try {
    res = await fetch(`${BASE}/api/events/${enc(eventId)}/receipt-photos`, { method: 'POST', headers, body: blob, signal });
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    throw new Error('We couldn’t reach the server to keep the photo.' + rest);
  }
  if (res.status === 401) throw new Error('Sign in to keep a photo with the receipt.' + rest);
  if (res.status === 403) throw new Error((await reason(res, 'We couldn’t keep the photo.')).replace(/\.?$/, '.'));   // the receipt is refused too
  if (!res.ok) throw new Error((await reason(res, 'We couldn’t keep the photo.')).replace(/\.?$/, '.') + rest);
  const data = await res.json().catch(() => null);
  if (!data || data.ok !== true || typeof data.path !== 'string') throw new Error('We couldn’t keep the photo.' + rest);
  return data.path;
}

/** receiptPhotoUrl(eventId, path) → { url, expiresIn }. The URL lasts minutes; ask again when it ends. */
export async function receiptPhotoUrl(eventId, path) {
  if (!BASE) throw new Error('The photo can’t be shown here.');
  let res;
  try {
    res = await fetch(`${BASE}/api/events/${enc(eventId)}/receipt-photos/url?path=${enc(path)}`, { headers: await authHeaders() });
  } catch { throw new Error('We couldn’t reach the server to show the photo.'); }
  if (!res.ok) throw new Error(await reason(res, 'The photo can’t be shown right now.'));
  const data = await res.json().catch(() => null);
  if (!data || typeof data.url !== 'string') throw new Error('The photo can’t be shown right now.');
  return { url: data.url, expiresIn: Number(data.expires_in) || 300 };
}

/** removeReceiptPhoto(eventId, path) → true when the file is gone. Never throws. */
export async function removeReceiptPhoto(eventId, path) {
  if (!BASE || !eventId || !path) return false;
  try {
    const res = await fetch(`${BASE}/api/events/${enc(eventId)}/receipt-photos?path=${enc(path)}`, { method: 'DELETE', headers: await authHeaders() });
    return res.ok;
  } catch { return false; }
}

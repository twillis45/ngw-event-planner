// How long a removed receipt photo lives on the server. ONE number for the copy; the backend's own constant is
// SWEEP_GRACE_HOURS in backend/app/routers/receipt_photos.py. A test (hostv2/test/aReceiptPhotoKeepsOneNumberAndOneWeek)
// reads that file and fails when the two differ, so the words on the screen cannot drift from the sweep.
export const RECEIPT_PHOTO_GRACE_HOURS = 168;
export const RECEIPT_PHOTO_GRACE_DAYS = RECEIPT_PHOTO_GRACE_HOURS / 24;

/** "The old one is deleted at least 7 days after the plan's last edit, so Undo works until then." */
export function graceSentence() {
  return 'deleted at least ' + RECEIPT_PHOTO_GRACE_DAYS + ' days after the plan’s last edit, so Undo works until then';
}

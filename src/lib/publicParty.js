// What ONE REPLY can add to the PUBLIC headcount ("N of us were there", "You + N
// others going"). The server's twin is _public_party in backend/app/going_count.py.
// The plus-one box is free text and the kids stepper has no end, so one reply is
// held to 20 people in all; a plus-one "number" over 20 (a phone number) is not a
// count and is one named person (review, 12/28/2026). The host's own counts are
// NOT held: guestTally and plusOneCount stay as they are.
import { plusOneCount } from './plusOneCount';

export const PUBLIC_PARTY_MAX = 20;

export function publicParty({ plusOne, kids } = {}) {
  const n = plusOneCount({ plusOne });
  const plus = n > PUBLIC_PARTY_MAX ? 1 : n;
  return Math.min(PUBLIC_PARTY_MAX, 1 + plus + Math.max(0, Math.round(Number(kids) || 0)));
}

// ─── A GUEST'S GROUP: ONE DEFAULT LIST FOR BOTH GUEST SCREENS ────────────────
// The older host-shell guest sheet and the shared guests kit each carried their
// own list (the sheet's datalist said Family, Friends, Work, Neighbors; the kit's
// said Family, Friends, Work). One list, here. Both Group fields show it, merged
// with the distinct groups the guests already have.
import { mergePickOptions } from './pickOrNew';

export const DEFAULT_GUEST_GROUPS = ['Family', 'Friends', 'Work', 'Neighbors'];

/** The Group choices for one guest: defaults, then the plan's own groups, then this guest's stored group. */
export const guestGroupOptions = (guests, stored) =>
  mergePickOptions(DEFAULT_GUEST_GROUPS, (guests || []).map((g) => g && g.group), stored);

// The one in-place guest panel's open state (owner 12/15/2026: "never can see or input the guests at the point a change needs to be made").
// Any surface opens it with openGuestPanel('unseated' | 'dietary' | 'all'); GuestPanelHost (mounted once in the shell) draws it.
// A tiny store, not props: Seats, Food, Split and Lodging are different trees and share nothing else.
import { useSyncExternalStore } from 'react';

let current = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export const openGuestPanel = (filter = 'all') => { current = { filter }; emit(); };
export const closeGuestPanel = () => { current = null; emit(); };
export const useGuestPanel = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current, () => null);

// A plan with two vendor conflicts, shared by the specs that need one on screen.
import { dateIn } from './fixtures.mjs';

// Its own event, not Wanda's: the Wanda sample's two signed contracts now carry a file (d820a0c20), which cleared the only two
// conflicts it had. A signed contract with no file on record is a conflict the board raises (vendor-conflicts), so two of them raise conflicts.
export const CONFLICTED = {
  id: 'conflict-ev', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'The Ironwood Room',
  guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', guests: [],
  vendors: [
    { id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Confirmed', cost: 2400, contractSigned: true },
    { id: 'v-dj', name: 'Marcus Kane DJ', category: 'DJ', status: 'Confirmed', cost: 550, contractSigned: true },
  ],
  budget: [], timeline: [],
};
export const seedConflicted = (page) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
  localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
  localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, CONFLICTED);

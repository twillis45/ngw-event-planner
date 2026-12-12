// ─── THE DAY AND THE CALENDAR AT IPAD AND DESKTOP SIZE: ONE SEEDED LIVE DAY (?neu=1) ─────────────────────────────
// Shared by theDayAtIpadAndDesktop and theCalendarAtIpadAndDesktop. A made-up plan whose run of show is the canvas's own
// (TD5: 17 moments, 7 done, 3:41 PM on the day), opened with the browser clock fixed there.
import { settled } from './fixtures.mjs';

export const TODAY = '2026-12-12';
const R = (id, time, segment, owner) => ({ id, time, segment, owner });
export const ROS = [
  R('r1', '10:00', 'Bake the mac & cheese', 'You'), R('r2', '10:05', 'Start the slow-cooked meats and the sides that hold', 'Jordan'),
  R('r3', '11:00', 'Drinks into coolers with plenty of ice', 'Rae'), R('r4', '12:00', 'Shade and seating placed', 'You'),
  R('r5', '13:00', 'Light the pit early', 'Jordan'), R('r6', '14:30', 'Foil pans warm, plates and cutlery out, bins staged, music tested', 'Rae'),
  R('r7', '15:00', 'Doors: drinks on ice, music on, first people at the grill', 'You'),
  R('r8', '15:45', 'First plates off the grill — feed the elders and kids first', 'Jordan'), R('r9', '15:55', 'Fix plates for the elders already seated', 'Rae'),
  R('r10', '16:30', 'Main service: sides out, the grill keeps going', 'Jordan'), R('r11', '17:15', 'Spades table and the music turns up', 'You'),
  R('r12', '17:45', 'The music turns over to the grown-folks set', 'You'), R('r13', '18:00', 'Dessert and the last round off the grill', 'Rae'),
  R('r14', '19:00', 'Wind down: to-go plates, kill the coals safely', 'Jordan'), R('r15', '20:00', 'Last call at the grill', 'Jordan'),
  R('r16', '21:00', 'Music down, chairs in, the long goodbyes', 'You'), R('r17', '22:00', 'Cool + scrape the grill, pack leftovers, return rentals', 'You'),
];
export const DONE_UP_TO = 7;
export const LIVE = {
  id: 'e2e-vp-day', name: 'Todd’s Winter Cookout', type: 'Cookout', honoree: 'Todd', createdAt: '2026-11-20', date: TODAY, startTime: '15:00', startTimeSource: 'host',
  venue: 'The back yard', venueAddress: '12 Oak Ln, Springfield, VA 22150', guestMode: 'count', guestCount: 30, guestEstimate: 30, guestCountSource: 'host',
  guests: [], vendors: [], budget: [], rosEdited: true, ros: ROS,
  rosDone: Object.fromEntries(ROS.slice(0, DONE_UP_TO).map((r) => [r.id, true])),
  timeline: [
    { id: 't1', week: 'Week of Dec 7', task: 'Check the forecast', done: false, due: '2026-12-09' },
    { id: 't2', week: 'Week of Dec 7', task: 'Grill master buys ribs, chicken, burgers', done: false, due: '2026-12-10' },
    { id: 't3', week: 'Week of Dec 7', task: 'Season and marinate the meat overnight', done: false, due: '2026-12-11' },
  ],
};

export const bootDay = async (page, vp, { at = TODAY + 'T15:41:00', event = LIVE, theme = 'dark', query = '' } = {}) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.clock.setFixedTime(new Date(at));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, [event, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + query); await settled(page);
  await page.waitForTimeout(400);
};

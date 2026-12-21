// Shared by _shouldClickScan.spec.mjs and everyReferenceOpensItsPlace.spec.mjs: a made-up Brunch with late steps, unseated yeses, a deposit owed and a vendor with
// phone / email / site / address (555 numbers, example.com).
import { AHEAD, dateIn } from './fieldKit.mjs';
export const TODAY = '2026-12-14';
export const guests = Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: ['Ana Cole', 'Ben Ortiz', 'Cara Lin', 'Dev Rao', 'Eli Park', 'Fay Wu', 'Gus Hale', 'Hana Ito', 'Ivo Reyes', 'Jo Kim', 'Kai Lee', 'Lou Diaz'][i],
  rsvp: ['Yes', 'Yes', 'Maybe', 'No', 'Yes', 'Yes', 'Maybe', 'Yes', 'Yes', 'No', 'Yes', 'Yes'][i], email: 'g' + i + '@example.com', phone: '(703) 555-01' + String(10 + i) }));
// a Brunch with the things a host acts on: late steps, unseated yeses, a deposit owed, a vendor with phone / email / site / address, money lines
export const BRUNCH = () => AHEAD({ id: 'e2e-should-click', name: 'Rosa’s Sunday Brunch', type: 'Brunch', date: dateIn(12, TODAY), guests, guestEstimate: 12, totalBudget: 1500,
  venue: 'Elm Court Hall', venueKind: 'venue', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true,
  vendors: [{ id: 'v1', name: 'Elm Court Catering', category: 'Catering', budgetCategory: 'Food', status: 'Confirmed', cost: 900, depositAmt: 300, depositPaid: false, depositDue: dateIn(-2, TODAY), phone: '(703) 555-0142', email: 'orders@example.com', website: 'https://example.com/elm', address: '12 Main St, Springfield, VA 22150' },
    { id: 'v2', name: 'Night Shift DJ', category: 'DJ', status: 'Quoted', cost: 600, phone: '(703) 555-0177' }],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 0 }, { id: 'drinks', category: 'Drinks', budgeted: 200, actual: 120 }],
  timeline: [{ id: 't1', week: 'Late', task: 'Order the flowers', done: false, due: dateIn(-5, TODAY) }, { id: 't2', week: 'Late', task: 'Confirm the caterer', done: false, due: dateIn(-2, TODAY) }, { id: 't3', week: 'This week', task: 'Send the playlist', done: false, due: dateIn(3, TODAY) }, { id: 't4', week: 'Done', task: 'Pick the date', done: true, due: dateIn(-9, TODAY) }] });

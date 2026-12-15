// Independent score 12/15/2026, item 2: a rented house still read as a room block on the Calendar.
const { calendarItems } = require('../planCalendar');
const HOUSE = { id: 'h', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09', guestCount: 8, venueCity: 'Nashville', venueState: 'TN',
  foodChoices: { dest_lodging: 'We are renting a house' }, lodging: { hotelName: 'Lakeside House', rate: 727, code: 'CONF-12345', from: 'typed off the confirmation', totalCost: 3200, deadline: '2027-01-20' } };
describe('a rented house reads as a house on the Calendar', () => {
  test('no "Group rate ends" and no "Final headcount due"', () => {
    const ev = { ...HOUSE, moneyDates: { headcountDue: '2027-02-01', refundDeadline: '2027-02-10' }, timeline: [] };
    const labels = calendarItems(ev, new Date('2026-12-15T12:00:00')).items.filter((i) => i.kind === 'money').map((i) => i.label).join(' | ');
    expect(labels).not.toMatch(/Group rate ends|Final headcount/);
    expect(labels).toMatch(/Booking deadline/);
  });
});

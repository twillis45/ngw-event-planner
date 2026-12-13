import { rainCallMoment } from '../rainCall';

test('finds the moment that makes the rain call, with its clock', () => {
  const ros = [{ time: '11:00', segment: 'Drinks into coolers' }, { time: '12:00', segment: 'Shade and seating placed; check the forecast and make the rain call' }];
  expect(rainCallMoment(ros)).toEqual({ time: '12:00 PM', segment: 'Shade and seating placed; check the forecast and make the rain call' });
});
test('null when no moment makes the call, so nothing is claimed', () => {
  expect(rainCallMoment([{ time: '11:00', segment: 'Drinks into coolers' }])).toBeNull();
  expect(rainCallMoment(null)).toBeNull();
});

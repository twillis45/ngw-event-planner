// ─── FARES YOU ARE COMPARING: ADD, CHOOSE, KEEP THE LINK (owner 12/13/2026: "finish the google first") ───
// Same shape as the stay shortlist: options, one chosen. Choosing is saved, not a half-filled form.
import { addFare, chooseFare, chosenFare } from '../flightFares';

test('adding a fare keeps the airline, the total and the link it came from', () => {
  const o = addFare([], { airline: 'Delta', total: 412, link: 'https://www.kayak.com/flights/IAD-MCO/2026-12-20' });
  expect(o).toEqual([{ airline: 'Delta', total: 412, link: 'https://www.kayak.com/flights/IAD-MCO/2026-12-20' }]);
});

test('no airline named says Another airline; a blank link is left off, never invented', () => {
  const o = addFare([], { airline: '', total: 99, link: '  ' });
  expect(o[0]).toEqual({ airline: 'Another airline', total: 99 });
});

test('a fare with no usable total is not added', () => {
  expect(addFare([{ airline: 'A', total: 1 }], { airline: 'B', total: null })).toHaveLength(1);
  expect(addFare([], { airline: 'B', total: 0 })).toHaveLength(0);
});

test('choosing marks exactly one fare chosen and clears the others', () => {
  let o = addFare(addFare([], { airline: 'A', total: 300 }), { airline: 'B', total: 250 });
  o = chooseFare(o, 1);
  expect(o.map((x) => x.status)).toEqual([undefined, 'chosen']);
  o = chooseFare(o, 0);
  expect(o.map((x) => x.status)).toEqual(['chosen', undefined]);
  expect(chosenFare(o)).toMatchObject({ airline: 'A', total: 300 });
});

test('choosing the chosen fare again lets it go; nothing chosen reads null', () => {
  const o = chooseFare(chooseFare(addFare([], { airline: 'A', total: 300 }), 0), 0);
  expect(chosenFare(o)).toBeNull();
});

test('removing the chosen fare leaves nothing chosen, and a bad index changes nothing', () => {
  const o = chooseFare(addFare([], { airline: 'A', total: 300 }), 0);
  expect(chooseFare(o, 5)).toEqual(o);
});

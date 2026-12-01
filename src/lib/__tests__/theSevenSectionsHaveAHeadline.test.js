// THE SEVEN MORE SECTIONS KEEP A STRONG HEADLINE (owner, 11/29/2026; UX_12 §4,
// "Go with recommendations" 11/30). Each headline is one fact read from what its
// sheet already shows. Made-up names and amounts only.
import { splitHeadline, cohostsHeadline, familyHeadline, helpHeadline,
  vendorsEmptyHeadline, seatingEmptyHeadline, tasksEmptyHeadline } from '../sectionHeadlines';

const people = [{ id: 'a', name: 'Sam' }, { id: 'b', name: 'Jordan' }];
describe('Split the costs', () => {
  test('nobody yet: the question', () => {
    expect(splitHeadline({}).figure).toBe('Who’s splitting?');
  });
  test('what is left to settle, from the same math the sheet prints', () => {
    const ev = { costSplit: { people, expenses: [{ id: 'x', who: 'a', what: 'Turkey', amount: 60 }] } };
    const h = splitHeadline(ev);
    expect(h.figure).toBe('$30.00 to settle');
    expect(h.sub).toBe('1 payment settles it — $30.00 each.');
  });
  test('paid equally: everyone is even', () => {
    const ev = { costSplit: { people, expenses: [{ id: 'x', who: 'a', amount: 40 }, { id: 'y', who: 'b', amount: 40 }] } };
    expect(splitHeadline(ev).figure).toBe('Everyone’s even');
  });
});

describe('Co-hosts', () => {
  test('none, or not loaded: the invite question', () => {
    expect(cohostsHeadline({}).figure).toBe('Plan it with someone?');
    expect(cohostsHeadline({ cohosts: [] }).figure).toBe('Plan it with someone?');
  });
  test('the count, singular and plural', () => {
    expect(cohostsHeadline({ cohosts: [{}] }).figure).toBe('1 co-host');
    expect(cohostsHeadline({ cohosts: [{}, {}] }).figure).toBe('2 co-hosts');
  });
  test('a co-host reads that they are one', () => {
    expect(cohostsHeadline({ isCohost: true }).figure).toBe('You’re co-hosting');
  });
});

describe('Share with family', () => {
  test('off: the question; on: that it is on', () => {
    expect(familyHeadline({}).figure).toBe('Share it with family?');
    expect(familyHeadline({ familyCode: 'abc123' }).figure).toBe('The link is on');
  });
});

describe('Feeling stuck?', () => {
  test('its own question leads; the next move is the line under it', () => {
    const h = helpHeadline({ label: 'Are you cooking the whole meal, or is it a potluck? · 4 open' });
    expect(h.figure).toBe('Have a specific question?');
    expect(h.sub).toBe('Your next move: Are you cooking the whole meal, or is it a potluck?');
    expect(helpHeadline(null).sub).toBe('Nothing is waiting on you right now.');
  });
});

describe('The empty states keep a headline', () => {
  test('People you’re hiring: nobody yet, with the count the sheet suggests', () => {
    expect(vendorsEmptyHeadline(5)).toEqual({ label: 'Who you’ve hired', figure: 'No one hired yet', sub: '5 kinds of help this event usually needs, below.' });
    expect(vendorsEmptyHeadline(0).sub).toBe('');
  });
  test('Who sits where and Your checklist', () => {
    expect(seatingEmptyHeadline().figure).toBe('No one to seat yet');
    expect(tasksEmptyHeadline().figure).toBe('No checklist yet');
  });
});

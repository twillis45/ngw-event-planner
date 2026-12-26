// WHICH DAY (owner, 12/25/2026): the weekday the host typed is not the typed date's, so the app asks. This is the design
// document's sentence table. Every clock is passed in; nothing here reads today. All sentences are invented.
import { parseSmartEventText } from './smartParseEvent';
import { effectiveAnswers, eventFromSentence } from './eventFromSentence';
import { clausesNotUsed } from './heardClauses';
import { isPlaceholderName } from './outwardReady';

const FRI = new Date(2026, 11, 25, 12);   // Friday, December 25, 2026
const MON = new Date(2026, 11, 28, 12);   // Monday, December 28, 2026
const parse = (s, now = FRI) => parseSmartEventText(s, { now });
const DAY = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });

describe('when it asks: the typed date first, then the weekday she said', () => {
  it.each([
    ['Sunday brunch Dec 30 for 12', 'Sunday', '2026-12-30', '2026-12-27'],
    ['Sunday brunch 12/30', 'Sunday', '2026-12-30', '2026-12-27'],
    ['Sunday brunch today', 'Sunday', '2026-12-25', '2026-12-27'],
    ['Sunday brunch tomorrow', 'Sunday', '2026-12-26', '2026-12-27'],
    ['Saturday dinner Dec 24', 'Saturday', '2027-12-24', '2027-12-25'],
    ['next Friday, Jan 7', 'Friday', '2027-01-07', '2027-01-08'],
    ['Friday dinner and Saturday brunch Dec 30', 'Friday', '2026-12-30', '2027-01-01'],
    ['Friday the 13th of November party', 'Friday', '2027-11-13', '2027-11-12'],
    ['birthday party Dec 30, a Sunday', 'Sunday', '2026-12-30', '2026-12-27'],
    ['birthday party Sun Jan 4', 'Sunday', '2027-01-04', '2027-01-03'],
    ['Saturday night dinner party Dec 30', 'Saturday', '2026-12-30', '2027-01-02'],
    ['brunch on Sunday, December 30', 'Sunday', '2026-12-30', '2026-12-27'],
    // An occasion of two words before the weekday (review, 12/26/2026).
    ['Baby shower Saturday Jan 10 for 20', 'Saturday', '2027-01-10', '2027-01-09'],
    ['Game night Thursday Jan 6', 'Thursday', '2027-01-06', '2027-01-07'],
    ['Bridal shower Saturday Jan 10', 'Saturday', '2027-01-10', '2027-01-09'],
    // A part of the day between the weekday and the date.
    ['Dinner Saturday night Dec 30', 'Saturday', '2026-12-30', '2027-01-02'],
  ])('%s', (s, said, date, other) => {
    const p = parse(s);
    expect(p.date).toBe(date);
    expect(p.weekdayClash).toEqual({ said, date, other });
    expect(DAY(other)).toBe(said);
    expect(DAY(date)).not.toBe(said);
  });

  it('the closest such day is already past: the next one after the typed date', () => {
    expect(parse('Sunday brunch Dec 29', MON).weekdayClash).toEqual({ said: 'Sunday', date: '2026-12-29', other: '2027-01-03' });
  });

  it.each([
    ['Sunday brunch Dec 28 2025'],
    ['Saturday brunch Dec 28 2025'],
    ['next Friday dinner'],
    ['Friday rehearsal dinner and Saturday wedding Jan 9'],
    ['Sunday Funday Jan 6'],
    ['Sunday Night Football watch party Dec 30'],
    ['Taco Tuesday Jan 7'],
    ['Team Taco Tuesday Jan 7'],
    // The first of two words is already an occasion, so the word beside the weekday could be anything (review 2).
    ['dinner Ruby Tuesday Dec 30'],
    ['birthday dinner Ruby Tuesday, Dec 30'],
    ['dinner Wine Wednesday Dec 31'],
    ['party Throwback Thursday Jan 6'],
    ['party Margarita Monday Dec 30'],
    ['dinner Aunt Wednesday Jan 7'],
    ['party not Saturday Jan 6'],
    ['dinner except Sunday Jan 6'],
    ['brunch every Sunday Jan 6'],
    ['Black Friday party Nov 27'],
    ['Friday the 13th movie night Feb 14'],
    ['family Sunday dinner Dec 30'],
    ['Saturday dinner in 2 weeks'],
    ['Thanksgiving dinner Saturday'],
    ['Friday Jan 9 to Sunday Jan 11'],
    ['Wednesday brunch Dec 30'],
    ['brunch Dec 30 for 12'],
    ['Sunday brunch for 12'],
    ['Sunday brunch in June 2027'],
  ])('no question: %s', (s) => {
    expect(parse(s).weekdayClash).toBeNull();
  });
});

describe('the name rule: a name made at creation never carries a weekday that is not the saved date\u2019s', () => {
  const made = (text, said = {}) => eventFromSentence({ text, parsed: parse(text), said, id: 'cust-x', rsvpCode: 'x', now: FRI });
  const T = 'Sunday brunch Dec 30 for 12';
  it('skipping the question keeps the typed date and drops the weekday: a bare occasion, so a real name is asked for', () => {
    const ev = made(T);
    expect([ev.date, ev.name]).toEqual(['2026-12-30', 'Brunch']);
    expect(isPlaceholderName(ev)).toBe(true);
  });
  it('the typed date picked: the same', () => expect(made(T, { fDate: '2026-12-30' }).name).toBe('Brunch'));
  it('the weekday\u2019s date picked: the weekday stays', () => {
    const ev = made(T, { fDate: '2026-12-27' });
    expect([ev.date, ev.name]).toEqual(['2026-12-27', 'Sunday Brunch']);
  });
  it('another day picked in the Date row: kept only when it matches', () => {
    expect(made(T, { fDate: '2027-01-03' }).name).toBe('Sunday Brunch');
    expect(made(T, { fDate: '2027-01-02' }).name).toBe('Brunch');
  });
  it.each([
    ['Mom\u2019s Sunday brunch Dec 30', 'Mom\u2019s Brunch'],
    ['birthday party Sun Jan 4', 'Birthday Party'],
    ['Sunday brunch Dec 30', 'Brunch'],
    ['brunch party Sunday Dec 30', 'Brunch Party'],
    // Part of a name: kept.
    ['Taco Tuesday cookout Dec 30', 'Taco Tuesday Cookout'],
    ['cookout Small Business Saturday Dec 30', 'Cookout Small Business Saturday'],
    ['Saturday night dinner party Dec 30', 'Dinner Party'],
    // Left open by the name reader's own pass: the honoree stands between the occasion and the weekday.
    ['birthday Sam Sunday Dec 30', 'Birthday Sam'],
    // A count belongs to its weekday: it leaves too, never "Second Brunch".
    ['Second Saturday brunch Dec 30', 'Brunch'],
    ['first Friday dinner Dec 30', 'Dinner'],
    ['Sunday Night Football watch party Dec 30', 'Sunday Night Football Watch Party'],
    // Two weekdays joined: the joiner leaves with the day that leaves, never "Or Brunch" (review 2, 12/26/2026).
    ['Saturday or Sunday brunch Dec 30', 'Brunch'],
    ['Saturday or Sunday brunch Dec 27', 'Sunday Brunch'],
    ['Sat or Sun brunch Dec 30', 'Brunch'],
    ['Saturday night or Sunday brunch Dec 30', 'Brunch'],
    // Two weekdays elsewhere in her sentence do not switch the rule off.
    ['Sunday brunch Dec 30, family in town Friday to Monday', 'Brunch'],
    ['Friday dinner Dec 30, reply by Monday or Tuesday', 'Dinner'],
    ['Friday night dinner Dec 30, Saturday and Sunday hikes', 'Dinner'],
    ['Mom\u2019s Sunday brunch Dec 30, hotel Friday and Saturday', 'Mom\u2019s Brunch'],
  ])('%s is named %s', (s, name) => expect(made(s).name).toBe(name));
  it('a span keeps a weekday that falls inside it', () => {
    expect(made('Sunday brunch Jan 1 to Jan 4').name).toBe('Sunday Brunch');
  });
  it('no date saved: her words are left alone', () => {
    expect(eventFromSentence({ text: 'Sunday brunch', parsed: { ...parse('Sunday brunch'), date: null }, id: 'c', rsvpCode: 'x', now: FRI }).name).toBe('Sunday Brunch');
  });
});

describe('"Didn\u2019t make it into the plan"', () => {
  // clausesNotUsed takes no clock, so this block pins one.
  beforeEach(() => { jest.useFakeTimers().setSystemTime(FRI); });
  afterEach(() => { jest.useRealTimers(); });
  it.each([
    'birthday party Dec 30, a Sunday, for 12',
    'birthday party Dec 30 a Sunday for 12',
    'brunch Dec 30, Sunday, for 12',
    // The part of the day and "which" beside the questioned weekday were heard too (review, 12/26/2026).
    'Saturday night dinner party Dec 30 for 8',
    'Sunday morning brunch Dec 30',
    'Friday night dinner Dec 30',
    'birthday party Dec 30 which is a Sunday',
  ])('the questioned weekday is not listed: %s', (s) => {
    expect(parse(s).weekdayClash).not.toBeNull();
    expect(clausesNotUsed(s)).toEqual([]);
  });
  it('the question is not something derived: a name the plan does not use is still listed', () => {
    expect(clausesNotUsed('Sunday Funday Jan 6')).toEqual(['Sunday Funday']);
  });
});

// ONE LIST EACH (rule 11): the files that read her dates share one month list, one set of parts of the day, one count list.
it('no reader keeps its own copy of the month, part-of-day or count words', () => {
  const read = (f) => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8');
  const src = ['eventName.js', 'smartParseEvent.js', 'weekdayClash.js'].map(read).join('\n');
  [/'jan', 'feb'/g, /morning\|afternoon\|evening\|night/g, /first\|second\|third/g].forEach((list) => {
    expect((src.match(list) || []).length).toBe(1);
  });
});

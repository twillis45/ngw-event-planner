// "dinner Saturday" saved 7:00 PM while the card's sentence said 6:00 PM (review, 12/25/2026). All data is invented.
import { eventFromSentence } from './eventFromSentence';
import { parseSmartEventText } from './smartParseEvent';
import { clock12 } from './startTime';

describe('the reason names the hour that was saved', () => {
  it.each(['dinner Saturday', 'dinner for 8 May 3', 'Thanksgiving dinner', 'wedding in June', 'cookout with dinner May 3', 'brunch Sunday', 'birthday June 5'])('%s', (text) => {
    const r = eventFromSentence({ text, parsed: parseSmartEventText(text), id: 'x', rsvpCode: 'X' });
    const e = r.event || r.ev || r;
    const named = String(e.startTimeWhy || '').match(/\d{1,2}:\d{2} [AP]M/g) || [];
    named.forEach((t) => expect(t).toBe(clock12(e.startTime)));
  });
});

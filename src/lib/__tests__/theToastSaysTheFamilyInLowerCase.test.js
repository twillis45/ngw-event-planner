// The toast reads the host's "Who is it for?" answer inside sentences. A leading
// article typed at the start of that field ("The whole family") is lower case
// mid-sentence; the name after it keeps its own capitals. (owner, 12/8/2026)
import { draftToast } from '../doItForMe';

const ev = (honoree, extra = {}) => ({ name: 'Cookout', type: 'Cookout', honoree, ...extra });

test('a leading "The" is lower case inside the toast and its subject', () => {
  const t = draftToast(ev('The whole family', { meaning_why: 'First time everyone’s home since the summer' }), { name: 'Todd' });
  expect(t.body).toContain('Tonight is about the whole family.');
  expect(t.body).toContain('to the whole family.');
  expect(t.body).not.toMatch(/about The /);
  expect(t.subject).toBe('A toast to the whole family');
});

test('the name after the article keeps its capitals', () => {
  const t = draftToast(ev('The Johnsons'), null);
  expect(t.body).toContain('Tonight is about the Johnsons.');
});

test('a name that is not an article is untouched', () => {
  const t = draftToast(ev('Theresa'), null);
  expect(t.body).toContain('Tonight is about Theresa.');
  const a = draftToast(ev('Andre'), null);
  expect(a.body).toContain('Tonight is about Andre.');
});

test('a sombre toast lowers the article too', () => {
  const t = draftToast(ev('The Colonel', { type: 'Memorial' }), null);
  expect(t.body).toMatch(/because of the Colonel/);
});

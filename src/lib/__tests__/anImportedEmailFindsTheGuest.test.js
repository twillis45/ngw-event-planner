// AN IMPORTED EMAIL FINDS THE GUEST WHO HAD NONE (seen live 11/28/2026 on
// 006820cb by the live-check session). Ada Pine is on the list with no email; the
// host imports a file with "Ada Pine, ada@example.com". The preview said "1
// updated" and so did the saved line, but the list gained a second Ada Pine with
// no reply: the preview matched her by name, the import only matched by name when
// the file's row had no email. One rule now, read by both: a row is this guest
// when their emails match, or when their names match and one of them has no email.
// Two different emails under one name stay two people. Made-up names only.
import Papa from 'papaparse';
import { transformRows, validateRows, computeMergeSummary, applyMerge } from '../csvParsers';

const rows = (csv) => validateRows(transformRows(Papa.parse(csv.trim(), { header: true, skipEmptyLines: true }).data, 'ngw'));
const list = () => ([
  { id: 'g1', name: 'Ada Pine', email: '', rsvp_status: 'Pending' },
  { id: 'g2', name: 'Bo Reed', email: 'bo@example.com', rsvp_status: 'Pending' },
]);

describe('a file that adds an email to a guest who had none', () => {
  const file = () => rows(`
name,email,rsvp_status
Ada Pine,ada@example.com,yes
`);
  test('the preview calls it an update', () => {
    expect(computeMergeSummary(list(), file(), 'merge')).toMatchObject({ willAdd: 0, willUpdate: 1 });
  });
  test('and the import updates her: one Ada, with the email and the reply', () => {
    const out = applyMerge(list(), file(), 'merge', 'b1');
    const adas = out.filter((g) => g.name === 'Ada Pine');
    expect(out).toHaveLength(2);
    expect(adas).toHaveLength(1);
    expect(adas[0]).toMatchObject({ id: 'g1', email: 'ada@example.com', rsvp_status: 'Yes' });
  });
  test('"add new only" leaves her as she is, adding no second Ada', () => {
    const out = applyMerge(list(), file(), 'add_new', 'b2');
    expect(out.filter((g) => g.name === 'Ada Pine')).toHaveLength(1);
  });
});

describe('the same name with a different email is a different person', () => {
  const file = () => rows(`
name,email,rsvp_status
Bo Reed,bo.other@example.com,yes
`);
  test('the preview calls it new', () => {
    expect(computeMergeSummary(list(), file(), 'merge')).toMatchObject({ willAdd: 1, willUpdate: 0 });
  });
  test('and the import adds them, leaving the first Bo unchanged', () => {
    const out = applyMerge(list(), file(), 'merge', 'b3');
    expect(out.filter((g) => g.name === 'Bo Reed')).toHaveLength(2);
    expect(out.find((g) => g.id === 'g2')).toMatchObject({ email: 'bo@example.com', rsvp_status: 'Pending' });
  });
});

test('the preview and the import agree on every row of a mixed file', () => {
  const file = rows(`
name,email,rsvp_status
Ada Pine,ada@example.com,yes
Bo Reed,bo@example.com,no
Bo Reed,bo.other@example.com,
Cy Lark,,maybe
`);
  const s = computeMergeSummary(list(), file, 'merge');
  const out = applyMerge(list(), file, 'merge', 'b4');
  expect(out.length - list().length).toBe(s.willAdd);
  expect(s).toMatchObject({ willAdd: 2, willUpdate: 2 });
});

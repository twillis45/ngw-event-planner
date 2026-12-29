// The helper note hears allergies typed in guest notes (audit 12/19, G9 follow-up). Server twin: backend/tests/test_helper_note_reads_typed_notes.py.
import rows from './fixtures/helperNote.fixture.json';
import { helperAllergyNote } from '../doItForMe';

test.each(rows.map((r) => [r.id, r]))('%s', (_id, r) => {
  expect(helperAllergyNote(r.event)).toBe(r.expect);
});

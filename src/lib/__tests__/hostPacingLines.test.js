// ─── WHAT YOUR TWO ANSWERS CHANGE, IN PLAIN WORDS (owner 12/13/2026: "close those gaps") ───
// Settings > How you plan asked two questions and answered with a toast. Now each answer says, under the options,
// what it changes today, and "people helping me" says whether any helper is actually on the plan. The words must
// match what the engine does (lib/playbooks computeHostAdaptation): first_time -> a few calls at a time, safety first;
// experienced -> the whole list, but it still slows down when you are behind; solo -> step by step on a big or hard
// event; has_help -> some decisions are worded around the helpers. Unanswered says nothing.
import { hostPacingLines } from '../hostPacing';

test('no answers: no lines', () => {
  expect(hostPacingLines({}, 0)).toEqual({ experience: null, capacity: null });
  expect(hostPacingLines(null, 0)).toEqual({ experience: null, capacity: null });
});

test('first time: says a few calls at a time and that safety stays first', () => {
  const l = hostPacingLines({ hostExperience: 'first_time' }, 0).experience;
  expect(l).toMatch(/few/i);
  expect(l).toMatch(/safety/i);
});

test('done before: says the whole list, and that it still slows down when you are behind', () => {
  const l = hostPacingLines({ hostExperience: 'experienced' }, 0).experience;
  expect(l).toMatch(/whole list|everything/i);
  expect(l).toMatch(/behind|short on time|close/i);
});

test('on my own: says step by step on a big or hard event', () => {
  expect(hostPacingLines({ hostCapacity: 'solo' }, 0).capacity).toMatch(/big or hard/i);
});

test('people helping: counts the helpers really on the plan, and says so when there are none', () => {
  expect(hostPacingLines({ hostCapacity: 'has_help' }, 2).capacity).toMatch(/2 helpers/);
  expect(hostPacingLines({ hostCapacity: 'has_help' }, 1).capacity).toMatch(/1 helper\b/);
  const none = hostPacingLines({ hostCapacity: 'has_help' }, 0).capacity;
  expect(none).toMatch(/no helper|none named|not named/i);
  expect(none).toMatch(/helpers/i);
});

test('the lines never promise what the engine does not do', () => {
  const all = Object.values(hostPacingLines({ hostExperience: 'first_time', hostCapacity: 'has_help' }, 2)).join(' ');
  expect(all).not.toMatch(/guarantee|always|never miss|automatic/i);
});

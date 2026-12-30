// GAPS4 #9: "20 adults 5 kids birthday" was planned for 20 and set to a child's party.
import { parseSmartEventText } from '../smartParseEvent';
import { ageBandPickFor } from '../heardFacts';
import { getPlaybook } from '../playbooks';

const now = new Date('2026-12-30T10:00:00');
const decisions = getPlaybook('Birthday').decisions;

it.each(['20 adults 5 kids birthday', 'birthday for 20 adults and 5 kids', 'birthday, 5 kids and 20 adults'])('%s', (s) => {
  expect(parseSmartEventText(s, { now }).guests).toBe(25);
  expect(ageBandPickFor(decisions, null, s)?.pick ?? '').not.toMatch(/child/i);
});

it.each(['kids birthday party for 12', '2 adults, kids birthday for 12 kids', 'my 7 year old\'s birthday'])('still a child\'s party: %s', (s) => {
  expect(ageBandPickFor(decisions, null, s)?.pick).toMatch(/child/i);
});

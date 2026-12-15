// ─── THE STAY WORDS, ONE SOURCE (owner review, 12/10/2026) ───────────────────
// The words that name the stay, for a group and for a plan for two. A plan for
// two declares `meta.audience: 'pair'` on its playbook; callers read that
// (playbooks isPairEvent) and pass the boolean here, so this leaf names no event
// type and imports nothing. "Where everyone stays" is wrong for two people;
// "where you are staying" is right, and the stay itself is still planned.
// Read by lodgingIntel (the ask), phaseProgress (Then, in order),
// assembleRevealEngines (the created timeline) and sectionDirectory (the door).
const GROUP = {
  ask: 'Sort where everyone stays',
  stage: 'Where Everyone Stays',
  why: 'Where everyone sleeps decides the food plan — so this one comes first.',
  door: 'Travel & where everyone stays',
  consequence: 'Rooms sell out and group rates expire — this one has a deadline the rest of the plan does not.',
  // The lodging cockpit's own words (owner 12/15/2026: "party wording leaking into a trip/stay flow"): the page's eyebrow, the
  // line that names the venue and the key that changes it, and what a plan held at home is called there.
  head: 'Where everyone stays', place: 'The venue', change: 'Change the venue', home: 'your place',
};
const PAIR = {
  ask: 'Sort where you are staying',
  stage: 'Where You Are Staying',
  why: 'Where you are staying decides the food plan — so this one comes first.',
  door: 'Travel & where you are staying',
  consequence: 'Rooms sell out — this one has a deadline the rest of the plan does not.',
  head: 'Where you are staying', place: 'Your stay', change: 'Change it', home: 'with people',
};
export const stayWords = (pair) => (pair ? PAIR : GROUP);

// Shiva — Event OS host playbook (data only). Audit 2.1; owner scheduled 1/1/2027.
//
// THE WORDS ARE A DRAFT: handoff/2026-12-28/MEMORIAL-plan-wording.md (workspace
// repo). Nobody who keeps shiva has read them; skill 12 gate 9 holds the ship.
// A label is "Title — the line under it". She is likely a mourner, not a host,
// so the first step hands the work over, and no step is ever late.
//
// No purchases, vendors, rentals or price range: none was researched.
//
// Sources, read 12/30/2026 by the researcher (not re-read when this was built):
//   reformjudaism.org/…/everything-you-need-know-about-jewish-custom-shiva
//   exploringjudaism.org/what-is-shivah/
//   chabad.org/library/article_cdo/aid/392726, …/aid/370616
//   jewishoakland.org/learn/setting-up-a-shiva-house/
//   templehbt.org/death-mourning-guide
//   templemicah.org/wp-content/uploads/2020/08/Shiva_Guide_7_27_16.pdf
//   jewishlink.news (Sephardic and Ashkenazic practice), myjewishlearning.com/article/sephardic-customs-during-shiva/
//   jimena.org/mourning-and-remembrance
//   nfpa.org religious candle safety sheet; fsis.usda.gov danger zone
// Timing of "Refrigerator", "Each evening", "Friday morning" and "Return what was
// borrowed" is our estimate. The sources differ on the length and the last day,
// so the app asks and never works either out.

import { fromTasks } from './memorialShape';

const task = (id, milestoneId, phase, when, label, more) => ({ id, milestoneId, phase, when, label, target: 'none', facts: [], neverLate: true, ...more });

const tasks = [
  task('t_sh_helper', 'sh_helper', 'planning', 'T-1d', 'Ask someone to run the house for you', { detail: 'A friend or relative who is not in mourning. They can take in the food, answer messages, and see visitors out. You can share this plan with them.', target: 'assign' }),
  task('t_sh_house', 'sh_house', 'planning', 'T-1d', 'Choose the house and the days', { detail: '{home}, yours, or another. Some families sit all seven days, and some sit fewer. It is your family’s choice.', target: 'details' }),
  task('t_sh_rabbi', 'sh_rabbi', 'planning', 'T-1d', 'Talk with your rabbi, if you have one', { detail: 'Ask about the last day, prayers at the house, and any holiday that week. They may have prayer books to lend.', detailByAnswer: { prayers: { No: 'Ask about the last day, and any holiday that week.' } } }),
  task('t_sh_hours', 'sh_hours', 'guest', 'T-1d', 'Set visiting hours and share them', { detail: 'Send the address, the days, and the hours. Leave time to eat and rest on your own.', target: 'details' }),
  task('t_sh_first_meal', 'sh_first_meal', 'food', 'T-1d', 'Let someone else bring the first meal', { detail: 'By custom, friends or neighbors bring the first meal. Tell them how many will eat, and about kosher food or allergies.', protects: 'diet', detailByAnswer: { kosher: { No: 'By custom, friends or neighbors bring the first meal. Tell them how many will eat, and about allergies.' } }, target: 'bringing' }),
  task('t_sh_meal_list', 'sh_meal_list', 'food', 'T-1d', 'Start a meal list', { detail: 'One list, so food does not all come on the same day. Put kosher needs and allergies at the top.', protects: 'diet', target: 'bringing', detailByAnswer: { kosher: { No: 'One list, so food does not all come on the same day. Put allergies at the top.' } } }),
  task('t_sh_ready', 'sh_ready', 'setup', 'T0 -0:30', 'Get the house ready', { detail: 'Chairs for visitors, and room in the refrigerator. If your family keeps them: low seats, a candle, covered mirrors, water at the door. If a candle burns day and night, keep it in a glass holder, in a sink or on a metal tray, away from curtains, children, and pets.', target: 'space', protects: 'fire' }),
  task('t_sh_tomorrow', 'sh_tomorrow', 'food', 'T0', 'Look over tomorrow', { detail: 'Who is bringing food, who is helping, and any change to the hours. During the day, put food back in the refrigerator within 2 hours, or 1 hour above 90°F.', each: 'night', protects: 'food', sources: ['fsis-danger-zone'], target: 'bringing' }),
  task('t_sh_pause', 'sh_pause', 'guest', 'T0', 'Pause for Shabbat', { detail: 'Tell people there are no visiting hours from Friday evening until Saturday night.', from: 'friday', whenChoice: { id: 'shabbat', in: ['Yes'], answered: true } }),
  task('t_sh_last', 'sh_last', 'planning', 'T0', 'Mark the last day, if you wish', { detail: 'Some families take a short walk together. Some hold a meal or a time of study. Some do nothing more.', from: 'last' }),
  task('t_sh_return', 'sh_return', 'cleanup', 'T0 +2d', 'Return what was borrowed', { detail: 'Chairs, prayer books, and dishes. Someone else can do this for you.', from: 'last', detailByAnswer: { prayers: { No: 'Chairs and dishes. Someone else can do this for you.' } }, target: 'borrowed' }),
];

const ask = (id, question, options, when) => ({
  id, ask: question, label: question, options, default: null, when, blocks: [], weight: 'med',
  reversibility: 'reversible', emotionalWeight: 'high', difmCapable: 'needs-host', noCostEffect: true,
});

const shiva = {
  type: 'Shiva',
  // No call, send or step of hers reads late: she is in mourning.
  neverLate: true,
  // Food is in the house for days, though the plan lists none: the food risks apply.
  foodServed: true,
  // Others bring the food: no dish of ours. No headcount, so no reply is chased, and no thank-you is owed.
  noDishes: true,
  noReplies: true,
  // The visiting hours are hers to set; a typed time is when people arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'home_gathering',
  family: 'home_hosted',
  recordKind: 'event',
  version: '1.0.0',
  // Our estimate, read from the first step. No guest count or length is researched, so none is stated.
  meta: { leadTimeDays: 1 },
  heartMoments: [],
  decisions: [
    ask('kosher', 'Does the house keep kosher?', ['Yes', 'No', 'Some guests do'], 'T-1d'),
    ask('shabbat', 'Do you keep Shabbat during shiva?', ['Yes', 'No', 'Not sure'], 'T-1d'),
    ask('prayers', 'Will there be prayers at the house?', ['Yes', 'No', 'Asking our rabbi'], 'T-1d'),
  ],
  ...fromTasks(tasks, ['t_sh_ready'], {
    during: [{ when: 'during', what: 'Put food back in the refrigerator within 2 hours, or 1 hour above 90°F.', sources: ['fsis-danger-zone'] }],
    // The shared allergy words speak of replies and a final menu; this house has neither.
    risks: [{ id: 'r_sh_allergy', hazard: 'allergy', target: 'allergy', severity: 'critical', trigger: 'Food allergies not collected', mitigation: 'Ask about food allergies, and tell the person keeping the meal list.' }],
  }),
};

export default shiva;

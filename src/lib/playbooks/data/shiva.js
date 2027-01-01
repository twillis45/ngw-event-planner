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
  task('t_sh_helper', 'sh_helper', 'planning', 'T-1d', 'Ask someone to run the house for you — A friend or relative who is not in mourning. They can take in the food, answer messages, and see visitors out. You can share this plan with them.'),
  task('t_sh_house', 'sh_house', 'planning', 'T-1d', 'Choose the house and the days — {home}, yours, or another. Some families sit all seven days, and some sit fewer. It is your family’s choice.', { target: 'details' }),
  task('t_sh_rabbi', 'sh_rabbi', 'planning', 'T-1d', 'Talk with your rabbi, if you have one — Ask about the last day, prayers at the house, and any holiday that week. They may have prayer books to lend.'),
  task('t_sh_hours', 'sh_hours', 'guest', 'T-1d', 'Set visiting hours and share them — Send the address, the days, and the hours. Leave time to eat and rest on your own.', { target: 'details' }),
  task('t_sh_first_meal', 'sh_first_meal', 'food', 'T-1d', 'Let someone else bring the first meal — By custom, friends or neighbors bring the first meal. Tell them how many will eat, and about kosher food or allergies.', { protects: 'diet' }),
  task('t_sh_meal_list', 'sh_meal_list', 'food', 'T-1d', 'Start a meal list — One list, so food does not all come on the same day. Put kosher needs and allergies at the top.', { protects: 'diet', target: 'bringing' }),
  task('t_sh_ready', 'sh_ready', 'setup', 'T0', 'Get the house ready — Chairs for visitors, and room in the refrigerator. If your family keeps them: low seats, a candle, covered mirrors, water at the door. If it burns day and night, keep it in a glass holder, in a sink or on a metal tray, away from curtains, children, and pets.', { target: 'space', protects: 'fire' }),
  task('t_sh_tomorrow', 'sh_tomorrow', 'food', 'T0', 'Look over tomorrow — Who is bringing food, who is helping, and any change to the hours. During the day, put food back in the refrigerator within 2 hours.', { protects: 'food', sources: ['fsis-danger-zone'] }),
  task('t_sh_shabbat', 'sh_shabbat', 'guest', 'T0', 'Pause for Shabbat — Tell people there are no visiting hours from Friday evening until Saturday night.', { from: 'friday', whenChoice: { id: 'shabbat', in: ['Yes'], answered: true } }),
  task('t_sh_last', 'sh_last', 'planning', 'T0', 'Mark the last day, if you wish — Some families take a short walk together. Some hold a meal or a time of study. Some do nothing more.', { from: 'last' }),
  task('t_sh_return', 'sh_return', 'cleanup', 'T0 +2d', 'Return what was borrowed — Chairs, prayer books, and dishes. Someone else can do this for you.', { from: 'last' }),
];

const ask = (id, question, options, when) => ({
  id, ask: question, label: question, options, default: null, when, blocks: [], weight: 'med',
  reversibility: 'reversible', emotionalWeight: 'high', difmCapable: 'needs-host', noCostEffect: true,
});

const shiva = {
  type: 'Shiva',
  // No call, send or step of hers reads late: she is in mourning.
  neverLate: true,
  // The visiting hours are hers to set; a typed time is when people arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'home_gathering',
  family: 'home_hosted',
  recordKind: 'event',
  version: '1.0.0',
  meta: { typicalGuests: { low: 10, default: 20, high: 60 }, typicalDurationHours: 3, leadTimeDays: 1, hostDifficulty: 'moderate', scaleBy: 'guestCount' },
  heartMoments: [],
  decisions: [
    ask('kosher', 'Does the house keep kosher?', ['Yes', 'No', 'Some guests do'], 'T-1d'),
    ask('shabbat', 'Do you keep Shabbat during shiva?', ['Yes', 'No', 'Not sure'], 'T-1d'),
    ask('prayers', 'Will there be prayers at the house?', ['Yes', 'No', 'Asking our rabbi'], 'T-1d'),
  ],
  ...fromTasks(tasks, ['t_sh_ready']),
};

export default shiva;

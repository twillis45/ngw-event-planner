// Memorial dinner — the one-year dinner, and a yahrzeit. Audit 2.1; owner
// scheduled 1/1/2027.
//
// THE WORDS ARE A DRAFT: handoff/2026-12-28/MEMORIAL-plan-wording.md (workspace
// repo). No bereaved parent or keeper of a yahrzeit has read them; skill 12 gate
// 9 holds the ship. A label is "Title — the line under it".
//
// It asks nothing about how or when they died, or their age, and assumes no
// faith, grave or burial. The app does not work out a Hebrew date.
// No purchases, vendors, rentals or price range: none was researched.
//
// Sources, read 12/30/2026 by the researcher (not re-read when this was built):
//   childrenshospital.org "Special Days, Holidays & Anniversaries"
//   americanhospice.org "Coping with Holidays and Family Celebrations"
//   tcf.org.uk/flip/special-occasions/; whatsyourgrief.com one-year brochure (sold by them)
//   exploringjudaism.org/yahrzeit-…; chabad.org/library/article_cdo/aid/281636
//   nyliturgy.org funeral guidelines; oca.org prayers for the departed
//   fsis.usda.gov (danger zone, Big 9); foodsafety.gov; usfa.fema.gov and nfpa.org candle pages
// Every lead time here is our estimate.

import { fromTasks } from './memorialShape';
import { PUT_AWAY_AT } from '../sharedSafety';

const task = (id, milestoneId, phase, when, label, more) => ({ id, milestoneId, phase, when, label, target: 'none', facts: [], ...more });

const PLACE_SAID = { id: 'where', in: ['At home', 'A restaurant', 'Someone else’s home'], answered: true };
const SHE_SHOPS = [{ id: 'where', in: ['At home', 'Someone else’s home'], answered: true }, { id: 'cook', in: ['I am'], answered: true }];

const tasks = [
  task('t_md_day', 'md_day', 'planning', 'T-28d', 'Choose the day — The date itself, or a day near it that is easier for your family.{yahrzeit}', { target: 'details' }),
  task('t_md_evening', 'md_evening', 'planning', 'T-28d', 'Decide what kind of evening you want — A quiet meal, time to share stories, or both. It can be small. You can change your mind.'),
  task('t_md_talk', 'md_talk', 'planning', 'T-21d', 'Talk with the people closest to {him} — Ask what they would like, and what would be hard. Include {his} brothers and sisters, if {he} had any.'),
  task('t_md_prayer', 'md_prayer', 'planning', 'T-21d', 'Ask about a prayer or service, if you wish — If you have a faith community, ask what they do at one year and which days are open.'),
  task('t_md_place', 'md_place', 'planning', 'T-21d', 'Choose the place — Home, a restaurant {he} liked, or someone else’s table. If you book, ask for a quiet spot.', { target: 'details' }),
  task('t_md_invite', 'md_invite', 'guest', 'T-14d', 'Invite people — Say it is one year, and what the evening will be. People may not remember the date.', { target: 'guests' }),
  task('t_md_food', 'md_food', 'food', 'T-7d', 'Choose the food — Maybe a dish {he} loved. Let others bring something. Ask about allergies and foods people do not eat.', { whenChoice: PLACE_SAID, sources: ['fsis-big9'], protects: 'diet' }),
  task('t_md_memory', 'md_memory', 'guest', 'T-7d', 'Ask for a photo or a memory, if you wish — People can bring one, send one, or write a few words. No one has to speak.'),
  task('t_md_stepin', 'md_stepin', 'planning', 'T-3d', 'Ask someone to step in for you — Someone who can look after the table if you need a few minutes, or want to stop early.'),
  task('t_md_count', 'md_count', 'guest', 'T-3d', 'See who is coming — A rough number is enough.', { target: 'guests' }),
  task('t_md_shop', 'md_shop', 'shopping', 'T-1d', 'Get the food — Or let someone else do the shopping.', { shopClock: true, whenChoice: SHE_SHOPS }),
  task('t_md_table', 'md_table', 'setup', 'T0 -0:30', 'Set the table — Add {his} photo or a candle, if you want one there. Keep it 12 inches from anything that can burn, and put it out before you leave the room.', { protects: 'fire' }),
  task('t_md_dinner', 'md_dinner', 'planning', 'T0', 'Have dinner together — Say {his} name. Tell a story, read what people wrote, or just eat.'),
  task('t_food_away', 'md_away', 'cleanup', 'T0 +2:00', 'Put leftovers in the refrigerator within 2 hours.', { target: 'day', protects: 'food', sources: ['fsis-danger-zone'], whenChoice: [PUT_AWAY_AT, { id: 'where', not: ['A restaurant'] }] }),
  task('t_md_keep', 'md_keep', 'memory', 'T0 +1d', 'Keep the photos and notes together — Put them in one place. There is nothing else you need to do.', { neverLate: true }),
];

const ask = (id, question, options, when) => ({
  id, ask: question, label: question, options, default: null, when, blocks: [], weight: 'med',
  reversibility: 'reversible', emotionalWeight: 'high', difmCapable: 'needs-host', noCostEffect: true,
});

const memorialDinner = {
  type: 'Memorial dinner',
  timeAnchor: { means: 'arrival' },
  solveFamily: 'home_gathering',
  family: 'home_hosted',
  recordKind: 'event',
  version: '1.0.0',
  meta: { typicalGuests: { low: 2, default: 10, high: 40 }, typicalDurationHours: 3, leadTimeDays: 28, hostDifficulty: 'moderate', scaleBy: 'guestCount' },
  heartMoments: [],
  decisions: [
    ask('prayer', 'Will there be a prayer or a service too?', ['Yes', 'No', 'Not sure'], 'T-21d'),
    ask('where', 'Where will you eat?', ['At home', 'A restaurant', 'Someone else’s home'], 'T-21d'),
    ask('cook', 'Who is cooking?', ['I am', 'Others are bringing dishes', 'Someone is making it for us'], 'T-7d'),
  ],
  ...fromTasks(tasks, ['t_md_table', 't_md_dinner']),
};

export default memorialDinner;

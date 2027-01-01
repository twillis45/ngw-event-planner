// ─── WHO THE DAY IS FOR, IN A STEP'S WORDS (audit 2.1, 1/1/2027) ─────────────
// A step says {home}, {him}, {his}, {he}. A relation word says which pronoun
// ("my son" → him); a name or "cousin" does not, and reads "them". Never guessed
// from a name. {oneYear} drops "it is one year" on a later yahrzeit. {yahrzeit} is said only when she used the word herself.
import { KIN_SOURCE } from './kinWords.mjs';

const HIM = /^(?:(?:step)?(?:great[\s-]*)?(?:grand)?(?:dad|daddy|father|pa|pop|pops|son|brother|husband|uncle|nephew|grandpa|grandad|granddad)|godfather)$/i;
const HER = /^(?:(?:step)?(?:great[\s-]*)?(?:grand)?(?:mom|mommy|mama|momma|mum|mother|ma|daughter|sister|wife|aunt|auntie|niece|grandma|granny)|godmother)$/i;
const KIN = new RegExp(`^${KIN_SOURCE}$`, 'i');
const FORMS = { him: ['him', 'his', 'he'], her: ['her', 'her', 'she'], them: ['them', 'their', 'they'] };
const YAHRZEIT_LINE = ' A yahrzeit follows the Hebrew calendar and begins the evening before. Your rabbi can confirm the date.';

export function fillHonoree(text, event) {
  const s = String(text || '');
  if (!s.includes('{')) return s;
  const who = String((event && event.honoree) || '').trim();
  const first = who.split(/\s+/)[0] || '';
  const [him, his, he] = FORMS[HIM.test(first) ? 'him' : HER.test(first) ? 'her' : 'them'];
  const home = !who ? 'Their home' : `${KIN.test(who) ? `Your ${who.toLowerCase()}` : who}’s home`;
  const yahrzeit = /yahrzeit/i.test(String((event && event.name) || '')) ? YAHRZEIT_LINE : '';
  // "Say it is one year" is the first year's line; a yahrzeit comes every year.
  const name = String((event && event.name) || '');
  const later = /yahrzeit/i.test(name) && !/\b(?:one|1|first|1st)[\s-]*(?:year|anniversary)/i.test(name);
  const oneYear = later ? 'Say' : 'Say it is one year, and';
  const by = { home, him, his, he, yahrzeit, oneYear };
  return s.replace(/\{(home|him|his|he|yahrzeit|oneYear)\}/g, (m, k) => by[k]);
}

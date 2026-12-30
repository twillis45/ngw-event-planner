// ─── WHO SHE MEANS BY "MY AUNT": THE RELATION WORDS, ONE LIST ────────────────
// Moved out of smartParseEvent (12/30/2026) so the sentence reader and the
// mourning reader (griefWords.mjs) share it. No imports: the invite loads it.
export const REL_WORDS = '(?:great[\\s-]*)?(?:grand)?(?:mom|mommy|mama|momma|mother|dad|daddy|father|pop|pops|ma|grandma|granny|grandmother|grandad|granddad|grandpa|grandfather|auntie|aunt|uncle|sister|brother|cousin|wife|husband|son|daughter|nephew|niece|godmother|godfather|bestie|best\\s+friend|friend|partner|fianc[\u00e9e]e?|boss|coach|teacher|mentor|pastor|neighbor|roommate|coworker|colleague)';
export const KIN_SOURCE = `(?:(?:step)?${REL_WORDS}|nana|papa|mum|(?:grand)?parents|(?:grand)?child|baby)(?:-in-law)?`;

// A word that goes in front of a name and stays with it: "Grandma Rose", "Mrs. Ellis".
const FAMILY_TITLE = 'aunt|auntie|uncle|(?:great[\\s-]*)?grand(?:ma|mother|pa|father|dad)|grandad|granny|nana|papa';
export const isFamilyTitle = (w) => new RegExp(`^(?:${FAMILY_TITLE})$`, 'i').test(w);
export const isTitle = (w) => new RegExp(`^(?:${FAMILY_TITLE}|mother|father|sister|brother|cousin|coach|pastor|deacon|elder|bishop|reverend|rev|dr|mr|mrs|ms|miss)\\.?$`, 'i').test(w);
// What a family calls someone, so it can stand where the name goes. "Husband" and "son" cannot.
export const isCallName = (w) => new RegExp(`^(?:${FAMILY_TITLE}|mom|mommy|mama|momma|mum|mother|dad|daddy|father|pop|pops)$`, 'i').test(w) && !/^(?:aunt|auntie|uncle)$/i.test(w);

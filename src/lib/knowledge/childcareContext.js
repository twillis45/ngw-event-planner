// demo/src/lib/knowledge/childcareContext.js — Wave-2p COVERAGE: kids/childcare safety axis.
// A safety-adjacent zero the Coverage re-score named. Grounded to childcare supervision-ratio standards.
export const CHILDCARE_SOURCES = {
  'childcaregov-ratios': {
    org: 'Childcare.gov — Supervision: Ratios and Group Sizes (table from Caring for Our Children, American Academy of Pediatrics, American Public Health Association and National Resource Center, 2019)',
    url: 'https://childcare.gov/consumer-education/regulated-child-care/supervision-ratios-and-group-sizes',
    fetched: '2026-07-16',
    lastVerified: '2026-12-30',
    steward: 'unassigned',
    claim: 'Recommended for child care centers, one adult for no more than: 3 infants under 12 months, 4 at 13 to 35 months, 7 at age 3, 8 at ages 4 and 5, 10 at ages 6 to 8, and 12 at ages 9 to 12. For large family child care homes the page is stricter for the youngest: 2 under 24 months and 3 at 24 to 35 months. Required ratios differ by state and type of program. These are child care recommendations, not party rules; the table comes from Caring for Our Children (2019).',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'cpsc-water-watcher-2017': {
    org: 'U.S. Consumer Product Safety Commission, Pool Safely — Never leave a child unattended in or near the water (January 17, 2017)',
    url: 'https://poolsafely.gov/simple-safety-steps-series-never-leave-a-child-unattended-in-or-near-the-water',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Designate an adult Water Watcher: "Assigned to watch children in the water, never leaving them unattended", who "Avoids talking on the phone or engaging in distracting, poolside conversations" and will call 911 and administer CPR. If a group of adults is present they "can take turns being Water Watchers, rotating shifts every 15 minutes." "Unfortunately, too many drownings occur at pool parties with many adults present - everyone thinks someone else is watching, when, in reality, no one is watching." Free Water Watcher cards with lanyards identify who is on duty.',
  },
  'aap-teen-parties-2024': {
    org: 'American Academy of Pediatrics — A Parent\'s Guide to Teen Parties, HealthyChildren.org (last updated 3/28/2024)',
    url: 'https://www.healthychildren.org/English/ages-stages/teen/Pages/A-Parents-Guide-to-Teen-Parties.aspx',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Hosting a teen party: "Keep parties small. There should be 10 to 15 teens for each adult. Make sure at least one adult is present at all times." "Set a guest list. The party should be for invited guests only. No \'crashers\' allowed." "Set a start and end time for the party. Check local curfew laws." Discuss rules with the teen before the party: no tobacco, alcohol or other drugs; no one can leave and then return; lights always left on; certain rooms off-limits. Have plenty of food and non-alcoholic beverages, and lock up your alcohol and any prescription or over-the-counter medicines. "Parents are legally responsible for anything that happens to a minor who has been served alcohol or other drugs in their home"; laws vary by state.',
  },
  'monstermg-kids-party-2025': {
    org: 'Monster Mini Golf (party venue) — host the perfect kids birthday party (March 14, 2025)',
    url: 'https://monsterminigolf.com/host-the-perfect-kids-birthday-party',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Kids\' party tips from a venue: "ask parents to list their children\'s allergies" with the invitation, and have "trusted adults available to escort children to the bathrooms" because younger children can wander.',
  },
};
const CHILDCARE_CATEGORIES = [{
  category: 'childcare',
  pattern: /childcare|child care|babysitt|kids'? (table|activity|zone|corner|room|area|plan|entertainment)|what do the (kids|children)|the little ones|kids'? supervision|kids activities?/i,
  antiPattern: /kids'? menu|kids'? meal|kids eat/i,
  factor: 'Kids & supervision safety',
  guideline: 'Plan real supervision for the children. For child care centers, experts recommend one adult for no more than 3 infants under 12 months, 4 at 13 to 35 months, 7 at age 3, 8 at ages 4 and 5, 10 at ages 6 to 8, and 12 at ages 9 to 12. For child care in a home, the numbers are lower for the youngest: 2 under age 2, and 3 at age 2. These are child care numbers, not party rules, so use them as a guide. A defined kids\' zone with an assigned watcher (and no pool/road/fire access unattended) keeps it safe while the grown-ups host.',
  tier: 'childcare-standard', sources: ['childcaregov-ratios'],
}];
export function detectChildcareCategory(d){ if(!d) return null; const h=`${d.id||''} ${d.label||''}`; for(const c of CHILDCARE_CATEGORIES){ if(c.pattern.test(h)&&!(c.antiPattern&&c.antiPattern.test(h))) return c; } return null; }
export function resolveChildcare(d){ const c=detectChildcareCategory(d); if(!c) return null; return {factor:c.factor,guideline:c.guideline,category:c.category,tier:c.tier,sources:c.sources.slice(),verificationStatus:'researched',resolvedBy:'childcare-resolver'}; }
export function isGroundedChildcare(x){ return !!(x&&typeof x==='object'&&typeof x.factor==='string'&&x.factor.trim()&&typeof x.guideline==='string'&&x.guideline.trim()&&x.tier==='childcare-standard'&&Array.isArray(x.sources)&&x.sources.length>0&&x.sources.every(s=>!!CHILDCARE_SOURCES[s])); }
export function childcareSourcesFor(x){ if(!x||!Array.isArray(x.sources)) return []; return x.sources.map(s=>CHILDCARE_SOURCES[s]).filter(Boolean); }
export function effectiveChildcare(d){ if(d&&isGroundedChildcare(d.childcareContext)) return d.childcareContext; return resolveChildcare(d); }

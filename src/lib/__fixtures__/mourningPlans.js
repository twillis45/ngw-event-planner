// THE TWO MOURNING PLANS, named once for every check that expects a party of each
// playbook (review of audit 2.1, 1/1/2027). A check that exempts them imports this;
// shivaAndMemorialDinner.test.js holds the list to these two.
export const MOURNING_PLANS = Object.freeze({
  Shiva: 'a mourner sits at home for days; there is no party program, menu of ours, headcount, money or thank-you',
  'Memorial dinner': 'a one-year dinner of mourning; not a party program, no menu of ours, no guest count we propose, no thank-you',
});
export const isMourningPlan = (type) => Object.prototype.hasOwnProperty.call(MOURNING_PLANS, type);

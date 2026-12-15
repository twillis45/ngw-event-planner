const fs = require('fs');
const { calendarItems } = require('../planCalendar');
const SEEDS = JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/seeds/seeds.json', 'utf8'));
test('cal', () => {
  const out = {};
  for (const [k, ev] of [['rental', SEEDS.group], ['couple', SEEDS.couple]]) {
    const items = calendarItems(JSON.parse(JSON.stringify(ev)), new Date('2026-12-15T12:00:00')) || {}; const arr = Array.isArray(items) ? items : Object.values(items).flat().filter((x) => x && x.label);
    out[k] = arr.filter((i) => /stay-|rate|Refund|payment|headcount/i.test((i.id || '') + (i.label || ''))).map((i) => i.date + ' ' + i.label.slice(0, 50));
  }
  fs.writeFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/cal-re.json', JSON.stringify(out, null, 1));
});

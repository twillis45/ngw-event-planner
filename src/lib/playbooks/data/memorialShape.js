// What Shiva and the Memorial dinner share: their steps are the whole plan. The
// milestones and the day's rows are read from the steps, so a title is written
// once, and everything a party plan would add is empty.
import { fillHonoree } from '../../honoreeWords';

const title = (t) => fillHonoree(t.label);

export function fromTasks(tasks, onTheDay, { during = [], risks = [] } = {}) {
  return {
    tasks,
    // Party risks a mourner is never handed: chasing a count, ice and drinks, a
    // late setup "as guests walk in", cleanup "at the end of the night".
    noTopics: ['headcount', 'ice', 'running-late', 'cleanup'],
    noThankYous: true,
    milestones: tasks.map((t) => ({ id: t.milestoneId, name: title(t), offsetDays: -(parseInt((/[+]?\s*(\d+)d/.exec(t.when) || [0, 0])[1], 10)) * (/^T-/.test(t.when) ? -1 : 1), owner: 'host', category: 'planning', risk: null })),
    purchases: [], rentalsGap: [], vendors: [], risks, contingencies: [],
    schedules: {
      preparation: [], setup: [], cleanup: [],
      program: [...tasks.filter((t) => onTheDay.includes(t.id)).map((t) => ({ when: t.when, what: title(t) })), ...during],
    },
    knowledge: { governanceVersion: '1.0.0', verificationStatus: 'synthesized', note: 'Draft wording; see the sources at the top of the playbook. No reader who keeps the day has reviewed it.', sources: [] },
  };
}

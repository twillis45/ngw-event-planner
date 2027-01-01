// The two mourning plans' own switches, read where the engine has no playbook in hand.
import shiva from './playbooks/data/shiva';
import memorialDinner from './playbooks/data/memorialDinner';

const PLANS = [shiva, memorialDinner];
export const mourningPlan = (event) => PLANS.find((p) => p.type === (event && event.type)) || null;

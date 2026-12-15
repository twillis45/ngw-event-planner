import { it } from 'vitest';
import { getPlaybook } from '../../src/lib/playbooks';
it('ids', () => { for (const t of ['Group Trip', 'Couples Trip']) { const pb = getPlaybook(t); console.log('IDS', t, JSON.stringify(((pb && pb.decisions) || []).map((d) => [d.id, d.default || (d.options || [])[0]]))); } });

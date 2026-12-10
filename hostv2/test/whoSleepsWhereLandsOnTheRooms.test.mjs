// ─── WHO SLEEPS WHERE LANDS ON THE ROOMS (owner screenshot 12/9/2026 10:57 PM: "doesn't go to correct place") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const LC = read('LodgingCockpit.jsx');

describe('"Plan who sleeps where" opens the room plan, whatever stage the stay is at', () => {
  it('the room plan opens above the stage she is at, not only once a stay is booked', () => {
    expect(LC).toContain("{focus === 'rooms' && stage !== 'booked' && <RoomsFirst event={event} patch={patch} onBack={goBackToPlan} />}");
    expect(LC).toContain('if (roomPlanPeople(event).length) return <RoomPlan event={event} patch={patch} focus="rooms" />;');
  });
  it('with a count and no names, it says what the rooms need and the way back', () => {
    expect(LC).toContain('Rooms are drawn from who’s coming by name');
    expect(LC).toContain('data-rooms-need-names onClick={onBack}>Back to the rest of the plan</button>');
  });
  it('a coming-up row keeps its focus on the way to the stay', () => {
    expect(read('HostShellV2.jsx')).toContain("if (u.kind === 'lodging') { goToLodgingCockpit(u.focus); return; }");
  });
});

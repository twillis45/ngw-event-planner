// A finger across the screen, as a phone sends it, for the next-through specs (fixtures.mjs finger(): real CDP touch in Chromium,
// touch pointer events elsewhere). from/to are page coordinates; the move is sent in `steps` slices so the page sees a drag, not a jump.
import { finger } from './fixtures.mjs';

export async function swipe(page, { from, to, steps = 8 }) {
  const f = await finger(page);
  await f.down(Math.round(from.x), Math.round(from.y));
  for (let i = 1; i <= steps; i += 1) {
    await f.move(Math.round(from.x + ((to.x - from.x) * i) / steps), Math.round(from.y + ((to.y - from.y) * i) / steps));
  }
  await f.up();
  await f.detach();
}

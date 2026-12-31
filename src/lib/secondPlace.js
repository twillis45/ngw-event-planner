// The second place of the day ("reception at Ruby Hall"), one line for every message and page guests read
// ('' when none). On its own so the guest invite stays light.
export const secondPlaceLine = (event) => (event && event.secondPlace && event.secondPlace.name ? `${event.secondPlace.label}: ${event.secondPlace.name}` : '');

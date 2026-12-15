// "1 day", "2 days": a count and its noun, the one place the singular is decided. (The Calendar's month header read "1 days".)
export const countOf = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

// The rain date's words (approved 1/1/2027), light enough for the guest pages.
export const rainDayWords = (day) => (/^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) ? new Date(day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : '');
export const rainRow = (day) => `Rain date: ${rainDayWords(day)}`;

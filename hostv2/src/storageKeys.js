// Browser-storage keys that more than the module owning them must read, the first paint's script included (it loads before the app).
export const THEME_KEY = 'ngw-theme';
export const LS_LAST_EVENT = 'ngw-hostv2-last-event';
export const LS_ACCOUNT_EVENTS = 'ngw-events';   // her plans from her account, kept on this device (lib/api/events.js writes it)

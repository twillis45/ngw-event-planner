// SE6: "Keep households together" (on unless she turns it off; kept on this device, ?neu=1 only).
export const KEEP_HOUSEHOLDS_KEY = 'ngw-neu-keep-households';
export const keepHouseholds = () => { try { return localStorage.getItem(KEEP_HOUSEHOLDS_KEY) !== '0'; } catch { return true; } };
export const setKeepHouseholds = (on) => { try { localStorage.setItem(KEEP_HOUSEHOLDS_KEY, on ? '1' : '0'); } catch { /* fine */ } };

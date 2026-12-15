// Measurement only: the base config, minus the four extra servers that each build a dist (disk was full, 12/15).
import base from './playwright.config.mjs';
export default { ...base, webServer: [base.webServer[0]] };

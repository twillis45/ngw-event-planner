// My own config (builder neu-day-morning): the base config's single web server, pointed at a copy of the pre-rebuild dist, so a RED run can wait in the
// queue without the rebuild changing what it serves. DM_DIST picks the folder (default dist-morning-old).
import base from './playwright.config.mjs';
const one = base.webServer[0];
export default { ...base, webServer: [{ ...one, command: one.command.replace('vite preview', 'vite preview --outDir ' + (process.env.DM_DIST || 'dist-morning-old')) }] };

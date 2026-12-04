// ─── THE SUITE REFUSES A BUNDLE NOT BUILT WITH e2e:build (12/2/2026) ─────────
//
// fixtures.mjs's header says why the canonical bundle is `npm run e2e:build`:
// it bakes REACT_APP_API_BASE_URL=https://e2e-mock.invalid, and the weather,
// unfurl and send surfaces read true only with it. Served a plain `vite build`,
// nothing warns: every spec that needs the base fails later on its own
// unrelated-looking line. On 12/2/2026 that happened in a flip-triage run (the
// tall iPad's weather read "element(s) not found" and was taken for a date bug,
// and hundreds of rows were counted as residue), and it had happened before
// (33 specs in Sprint 0). So the suite checks once, before any test: the
// served entry bundle must carry the fake host, or the run stops here, named.
//
// Runs as Playwright's globalSetup, after the webServer is up, so it covers
// every spec, including those that import @playwright/test directly.
const FAKE_HOST = 'e2e-mock.invalid';

export const bundleHasApiBase = async (baseURL) => {
  const root = baseURL.endsWith('/') ? baseURL : baseURL + '/';
  const html = await (await fetch(root)).text();
  const entries = [...html.matchAll(/<script[^>]*\bsrc="([^"]+\.js)"/g)].map((m) => new URL(m[1], root).href);
  if (!entries.length) throw new Error(`e2e build guard: no entry script in ${root}`);
  for (const src of entries) {
    if ((await (await fetch(src)).text()).includes(FAKE_HOST)) return true;
  }
  return false;
};

export default async function globalSetup(config) {
  const baseURL = (config.projects[0] && config.projects[0].use && config.projects[0].use.baseURL) || '';
  if (!baseURL) return;
  if (!(await bundleHasApiBase(baseURL))) {
    throw new Error(
      `Built without e2e:build: the bundle served at ${baseURL} has no REACT_APP_API_BASE_URL `
      + `(${FAKE_HOST}). Rebuild with \`npm run e2e:build\` before running this suite; `
      + 'a plain `vite build` / `npm run build` fails weather, unfurl and send specs for reasons that look unrelated.');
  }
}

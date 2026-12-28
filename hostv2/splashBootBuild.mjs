// splash-boot-<hash>.js: the first paint's script, bundled from the same modules the app reads (src/splashBoot.js). One builder, read by
// vite.config.js and by the test that runs the result. esbuild is vite's own dependency; nothing new is installed.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

// The script needs the event store's key and nothing the store does. The store reports failures through a module that reads
// `process`, which a bare browser does not have: marked free of side effects here, it is left out unless something calls it.
const leaveOutTelemetry = {
  name: 'leave-out-telemetry',
  setup(b) { b.onResolve({ filter: /\/failureTelemetry$/ }, (a) => ({ path: join(a.resolveDir, a.path + '.js'), sideEffects: false })); },
};

export const splashBootJs = async () => (await build({
  stdin: { contents: "import { splashBoot } from './splashBoot.js'; splashBoot(window);", resolveDir: at('./src') },
  bundle: true, format: 'iife', minify: true, write: false, logLevel: 'error', alias: { '@app': at('../src') }, plugins: [leaveOutTelemetry],
})).outputFiles[0].text;

// Named by its content, like every other script: the offline worker answers a precached file by name and is itself replaced only
// when a name changes (src/offline), so a fixed name could leave last month's rule in front of this month's app.
export const splashBootFile = async () => {
  const source = await splashBootJs();
  return { fileName: `assets/splash-boot-${createHash('sha256').update(source).digest('hex').slice(0, 8)}.js`, source };
};

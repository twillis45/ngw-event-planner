import hostConfig from '../../hostv2/vite.config.js';
import { cspPlugin } from '../../hostv2/cspPolicy.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
export default env => {
  const config = hostConfig(env);
  config.root = path.resolve(here, '../../hostv2');
  config.base = './';
  // The iOS app: NATIVE_PASS_MODE 'none' (src/lib/nativeBuild.js).
  config.define['globalThis.__NGW_IOS_APP__'] = 'true';
  const appEnv = JSON.parse(config.define['process.env']);
  // A native build must not inherit a web deployment's cloud credentials/targets.
  for (const key of ['API_BASE_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY']) {
    appEnv['REACT_APP_' + key] = process.env['REACT_APP_NATIVE_' + key] || '';
  }
  // Billing is live on the server, so the pass gates must answer the same way
  // here (they stay off without an API base).
  appEnv.REACT_APP_BILLING_LIVE = '1';
  appEnv.REACT_APP_PUBLIC_APP_URL = process.env.REACT_APP_PUBLIC_APP_URL || '';
  appEnv.REACT_APP_AUTH_REDIRECT = process.env.REACT_APP_AUTH_REDIRECT || 'com.noguessworksystems.events://auth-callback';
  appEnv.REACT_APP_NATIVE_DEBUG = process.env.REACT_APP_NATIVE_DEBUG === '0' ? '0' : '1';
  config.define['process.env'] = JSON.stringify(appEnv);
  config.build = { outDir: path.join(here, 'www'), emptyOutDir: true, target: 'safari17' };
  // The web config's policy was built from the web env: rebuild it from the
  // values this bundle bakes, or connect-src blocks its own API and sign-in.
  config.plugins = config.plugins.filter(p => !['ngw-offline-shell', 'ngw-csp'].includes(p.name));
  config.plugins.push(cspPlugin(appEnv, env.command));
  config.plugins.push({ name: 'ngw-bundled-native-entry', transformIndexHtml: { order: 'pre', handler: html => html
    .replace('src="/src/main.jsx"', 'src="/../native/hostv2/runtime/bootstrap.js"')
    .replace(/<link[^>]+rel="manifest"[^>]*>/g, '') } });
  return config;
};

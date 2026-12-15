// Scratch config (NOT committed): the repo config on a free port, because the owner's Mac already has another session's preview on 5233.
import base from './playwright.config.mjs';
import { previewUrl } from './deployBase.mjs';
const PORT = 5433;
export default { ...base, outputDir: '/private/tmp/claude-501/s/510490168880/scratchpad/r2/pw-out',
  use: { ...base.use, baseURL: previewUrl(PORT) },
  webServer: [{ command: `E2E_BASE=1 npx vite preview --port ${PORT} --strictPort --host 127.0.0.1`, url: previewUrl(PORT), reuseExistingServer: false, timeout: 60000 }] };

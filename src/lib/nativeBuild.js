// Which build this is. `globalThis.__NGW_IOS_APP__` is replaced by the bundler:
// hostv2/vite.config.js says false (so every iOS branch is off in the web
// bundle), native/hostv2/vite.config.mjs says true. Jest and CRA define
// nothing and read as web.
export const IOS_APP = globalThis.__NGW_IOS_APP__ === true;

// NATIVE_PASS_MODE (2026-11-05 execution plan, D-N1 fallback): 'none' in the
// iOS build — no price, purchase link or website-purchase mention, and pass
// features stay locked even for a pass bought on the web (App Review 3.1.3(b)).
export const NATIVE_PASS_MODE = IOS_APP ? 'none' : 'web';
// The same fact as a literal, so the bundler can drop the branch.
export const NO_PASS_SALES = IOS_APP;
export const NOT_IN_APP = 'Not included in this app.';

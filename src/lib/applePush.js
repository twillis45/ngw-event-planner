// Apple's web push service (Safari on a Mac, iPhone and iPad). One place: the
// app and the service worker both ask "is this device Apple's?" of the address
// the browser gave, and backend web_push.PUSH_HOSTS sends to the same host
// (hostv2/test/pushWorker.test.mjs holds the two together).
export const APPLE_PUSH_HOST = 'push.apple.com';

export function isApplePush(endpoint) {
  try {
    const host = new URL(endpoint).hostname;
    return host === APPLE_PUSH_HOST || host.endsWith(`.${APPLE_PUSH_HOST}`);
  } catch {
    return false;
  }
}

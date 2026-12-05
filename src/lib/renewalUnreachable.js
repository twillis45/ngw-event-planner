// A renewal of the sign-in that never reached the account (offline, a fetch
// that threw, a timeout, the account's server failing with a 5xx). It is not a
// refusal, so it is never read as "signed out": it rejects the way a dropped
// connection does (a TypeError), and each reader says what it says for a lost
// connection (PR #464; live check of .6, 12/4/2026). Its own module so the
// client (lib/supabaseClient) and the reader (lib/apiAuth) share one class.
export class RenewalUnreachable extends TypeError {
  constructor(cause) {
    super('Failed to fetch: couldn’t reach the account to renew the sign-in');
    this.name = 'RenewalUnreachable';
    this.cause = cause;
  }
}

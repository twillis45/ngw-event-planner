/** @jest-environment node */
// THE POLICIES DESCRIBE THE APP (owner, 12/2/2026: fix the facts now, the
// attorney reviews the corrected text). docs/legal/ATTORNEY_PACKET_2026-12.md
// §1 lists where the pages published 11/20 had drifted from the product. Each
// test below pins one correction, on the draft (the source) and on the built
// page (what visitors read), so neither can drift back alone.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
// Text a visitor reads: tags gone, whitespace collapsed. Drafts lose their
// ⟶ … ⟵ citations, which the publish step strips too.
const plain = (s) => s
  .replace(/⟶[\s\S]*?⟵/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'").replace(/&ldquo;|&rdquo;|“|”/g, '"')
  .replace(/\s+/g, ' ');

const terms = {
  draft: plain(read('docs/legal/TERMS_OF_SERVICE_DRAFT.md')),
  page: plain(read('hostv2/public/legal/terms.html')),
};
const privacy = {
  draft: plain(read('docs/legal/PRIVACY_POLICY_DRAFT.md')),
  page: plain(read('hostv2/public/legal/privacy.html')),
};
const both = (doc, fn) => { fn(doc.draft, 'draft'); fn(doc.page, 'page'); };

describe('the terms and privacy pages say what the app does', () => {
  test('1. every event is free to plan; the terms no longer say only the first one is', () => {
    both(terms, (t) => {
      expect(t).not.toMatch(/any event after your first/i);
      expect(t).not.toMatch(/first event of your own/i);
      expect(t).toMatch(/every event/i);
    });
  });

  test('2. a question typed into Ask goes to Anthropic, and no page says a free-form prompt is impossible', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/cannot send a free-form prompt/i);
      expect(t).toMatch(/Ask[^.]*Anthropic/);
    });
    both(terms, (t) => {
      expect(t).not.toMatch(/cannot send a free-form prompt/i);
    });
  });

  test('3. plan reminders are described as possible, not as running: nothing schedules them in production (owner, 12/2)', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/we email you a short note/i);
      expect(t).not.toMatch(/and we send a reminder about a week before/i);
      expect(t).toMatch(/We may email you a Monday planning note/i);
    });
  });

  test('3b. guest photos: no page says a nightly job deletes them, while none runs (owner, 12/2)', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/A nightly job does this/i);
      expect(t).not.toMatch(/its photos go within a day/i);
    });
  });

  test('4. an emailed invitation carries a reply link of the guest\'s own', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/we do not set an identity on you/i);
      expect(t).toMatch(/link of your own/i);
    });
    both(terms, (t) => expect(t).toMatch(/link of their own/i));
  });

  test('5. vendor briefs carry counts per diet, never names', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/guest dietary details are not in that list/i);
      expect(t).toMatch(/counts? per diet/i);
    });
    both(terms, (t) => expect(t).toMatch(/counts? per diet/i));
  });

  test('7. the forecast lookup can send the venue\'s town or name, and no page says "never its name"', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/never its name/i);
      expect(t).toMatch(/ZIP code or town/i);
    });
  });

  test('8. email stop records are named, with how long they are kept', () => {
    both(privacy, (t) => expect(t).toMatch(/stop records?[\s\S]{0,300}?kept until you delete your account or the event/i));
  });

  test('8b. an account-level stop is kept after account deletion, so the address stays stopped', () => {
    both(privacy, (t) => expect(t).toMatch(/stop plan reminders or offers[^.]*keep just your email address and that choice, even after you delete your account/i));
  });

  test('9. co-hosts can read and change the event, and the pages say so', () => {
    both(privacy, (t) => {
      expect(t).not.toMatch(/allow only that studio's members to read or change it/i);
      expect(t).toMatch(/co-hosts[^.]*read and change/i);
    });
    both(terms, (t) => {
      expect(t).not.toMatch(/let only that studio's members read or change them/i);
      expect(t).toMatch(/co-hosts[^.]*read and change/i);
    });
  });

  test('T37. Cloudflare carries every request to the app, not only the sign-in check', () => {
    both(privacy, (t) => {
      expect(t).toMatch(/Cloudflare[^.]{0,120}every request your browser makes to the app/i);
      expect(t).not.toMatch(/Cloudflare \(Turnstile\) \|? ?When you sign in, your browser's visit/);
    });
  });

  test('both pages carry the corrected effective date', () => {
    both(terms, (t) => expect(t).toMatch(/Effective[:*\s]*December 3, 2026/));
    both(privacy, (t) => expect(t).toMatch(/Effective[:*\s]*December 3, 2026/));
  });
});

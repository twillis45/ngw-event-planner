// ─── CONTACT LINK: THE ONE WAY A SCREEN OFFERS A CALL, TEXT, EMAIL, SITE OR MAP ─
//
// Owner, 12/8/2026 (contact glyphs, approved renders): every place that lets a
// host reach someone draws the same labeled link, a glyph and a word, 44px high:
//
//     [ call  Call ]   [ text  Text ]   [ email  Email ]   [ web  Website ]   [ map  Directions ]
//
// ONE SOURCE. Every surface renders <ContactLink>; no screen builds its own
// tel:, sms: or mailto: link (contactLinksAreLabeled / everyContactIsALabeledLink
// hold that). The href, the word, the validity check and the glyph all live here.
//
// TRUTH (UX_07). A link shows only when its value is real and well-formed, through
// lib/contactFormat (a phone that can be dialed, an email that is a whole email),
// and a website only ever becomes http(s). Nothing is invented, scraped or
// guessed. A link only OPENS the phone's own app (Phone, Messages, Mail, a
// browser, a maps app). Nothing is sent from here, so no copy implies it.
//
// THE LABEL RULE (one place, here). The word is the act: "Call", "Text", "Email",
// "Website", "Directions". The person is named in the word only where several
// people share the row ("Call Rosa" beside "Call Sam"); a lone row says "Call",
// because the row already says who. The accessible name still carries the person
// when it is known ("Call Rosa"), and begins with the visible word.
//
// A link that carries a drafted message BODY (a thank-you, a note) says where it
// opens, never that it sent: "Open in Messages", "Open in Mail".
//
// ICON-ONLY is the one exception, and only on guest detail: its rows already say
// Phone and Email, the value is beside the button, and a labeled link would crowd
// the row at 390. It keeps a 44px square and the name "Call Dana" for readers.
//
// A glyph is never the hit target (glyphs.jsx): the 44px belongs to this link.
import { Glyph } from './glyphs.jsx';
import { phoneHref, emailProblem, cleanEmail } from '@app/lib/contactFormat';

/** kind -> the glyph and the word that name the act. */
export const CONTACT_KINDS = Object.freeze({
  call: { glyph: 'call', word: 'Call' },
  text: { glyph: 'text', word: 'Text', composer: 'Open in Messages' },
  email: { glyph: 'email', word: 'Email', composer: 'Open in Mail' },
  web: { glyph: 'web', word: 'Website' },
  map: { glyph: 'map', word: 'Directions' },
});

const str = (v) => String(v == null ? '' : v).trim();
const firstOf = (name) => str(name).split(/\s+/)[0];

// A website only ever becomes an http(s) link with a real host; anything else
// stays out (never javascript:, never a bare word).
function webHref(value) {
  const u = str(value);
  if (!u || /\s/.test(u)) return null;
  const full = /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u;
  try {
    const x = new URL(full);
    if (x.protocol !== 'https:' && x.protocol !== 'http:') return null;
    return /\./.test(x.hostname) ? x.href : null;
  } catch { return null; }
}

/**
 * contactHref(kind, value, { body, subject }) -> the link's href, or null when
 * the value is not real and well-formed. `body`/`subject` ride a text or an
 * email as the drafted message; they open the composer, they send nothing.
 */
export function contactHref(kind, value, { body, subject, anyone = false } = {}) {
  if (kind === 'call') return phoneHref(value, 'tel');
  if (kind === 'text') {
    // `anyone`: a draft that names no recipient yet; the host picks one in her own Messages.
    const h = anyone && !str(value) ? 'sms:' : phoneHref(value, 'sms');
    return h && body != null ? h + '?&body=' + encodeURIComponent(body) : h;
  }
  if (kind === 'email') {
    const e = str(value);
    const none = anyone && !e;
    if (!none && (!e || emailProblem(e))) return null;
    const q = [];
    if (subject != null) q.push('subject=' + encodeURIComponent(subject));
    if (body != null) q.push('body=' + encodeURIComponent(body));
    return 'mailto:' + (none ? '' : encodeURIComponent(cleanEmail(e)).replace(/%40/g, '@')) + (q.length ? '?' + q.join('&') : '');
  }
  if (kind === 'web') return webHref(value);
  if (kind === 'map') {
    const q = str(value);
    return q ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q) : null;
  }
  return null;
}

/** The visible word: the act, plus the first name only where several share the row. */
export function contactLabel(kind, { name, several = false, composer = false } = {}) {
  const k = CONTACT_KINDS[kind];
  if (!k) return '';
  if (composer && k.composer) return k.composer;
  const first = firstOf(name);
  return several && first ? k.word + ' ' + first : k.word;
}

// `lit` draws it as the sheet's one lit button (her own Mail or Messages on a vendor draft).
// `draft` marks a link that carries a drafted message the caller built (the send
// sheet's own text). `href` is its address when a library already built it (it may
// name no one yet): a string draws the link, null hides it. `disabled` draws the same glyph and word as a button that does
// nothing (a send sheet with no reply link yet), so the row does not change shape.
export default function ContactLink({ kind, value, body, subject, href: given, draft, disabled, name, several, iconOnly, detail, className, lit, base = 'mini', ...rest }) {
  const k = CONTACT_KINDS[kind];
  const href = !k ? null : given !== undefined ? given : contactHref(kind, value, { body, subject });
  if (!href && !disabled) return null;
  const composer = body != null || !!draft; // a drafted message opens a composer; a subject alone is still just an email
  const word = contactLabel(kind, { name, several, composer });
  const first = firstOf(name);
  const named = !composer && first ? k.word + ' ' + first : null; // the accessible name, when the person is known
  const outside = kind === 'web' || kind === 'map';
  const aim = outside ? { target: '_blank', rel: 'noopener noreferrer' } : null;
  if (iconOnly) {
    return (
      <a className={'ged-icon' + (className ? ' ' + className : '')} href={href} aria-label={named || k.word} data-contact={kind} {...aim} {...rest}>
        <Glyph name={k.glyph} size={20} />
      </a>
    );
  }
  if (disabled) {
    return (
      <button type="button" className={base + ' clink' + (className ? ' ' + className : '')} disabled data-contact={kind} {...rest}>
        <Glyph name={k.glyph} size={16} />
        <span>{word}</span>
      </button>
    );
  }
  return (
    <a className={(lit ? 'cta' : base) + ' clink' + (className ? ' ' + className : '')} href={href} aria-label={named && named !== word ? named : undefined} data-contact={kind} {...aim} {...rest}>
      <Glyph name={k.glyph} size={16} />
      <span>{word}</span>
      {detail ? <>{' '}<span className="clink-detail">{detail}</span></> : null}
    </a>
  );
}

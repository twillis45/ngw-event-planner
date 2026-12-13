// airlineLogos — which airlines have an owner-supplied, full-color logo file bundled with the app (owner ruling 12/13/2026).
// The files live in hostv2/public/airline-logos/ and are named by slug; manifest.json maps a two-letter code to a slug
// (`byIata`) and says whether the file is a compact `icon` or a wide `logo` wordmark (`entries`). Read that folder's README:
// the marks are NOT licensed, they only identify an airline beside a flight, and nothing is ever fetched from a third party.
// A code with no entry (Spirit NK, Sun Country SY) is not an error: it keeps the neutral two-letter tile.
import manifest from '../../hostv2/public/airline-logos/manifest.json';

const VARIANT = new Map(manifest.entries.map((e) => [e.slug, e.variant]));

/** { slug, variant: 'icon'|'logo' } for an airline code, or null. */
export function logoFor(code, byIata = manifest.byIata) {
  const slug = byIata && Object.prototype.hasOwnProperty.call(byIata, code) ? byIata[code] : null;
  return slug && VARIANT.has(slug) ? { slug, variant: VARIANT.get(slug) } : null;
}
/** The app's own address for a slug. `base` is the build's base path (relative or absolute), never a third party. */
export const logoUrl = (slug, base = '/') => String(base || '/').replace(/\/?$/, '/') + 'airline-logos/' + slug + '.svg';

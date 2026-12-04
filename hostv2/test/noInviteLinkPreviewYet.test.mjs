// ─── THE LINK PREVIEW (OG image): NO SURFACE YET (code fact; coordinator
// ruling (A), 12/4/2026) ──────────────────────────────────────────────────────
// The r2b renders drew a 1200×630 link preview. The code has none for an
// invite: guest links are the app's page, and no server route or static page
// emits og:image (backend/app/routers/lodging.py only READS other sites' tags).
// So the paper cards ship with a flat email picture and flat print, and this
// tripwire fails the day a preview is added: it must then draw a paper card
// FLAT (lib/inviteTone paperFlat: paper color, ink, one foil ink), and this
// sweep is replaced by that preview's own test. Building one is a separate
// backlog slice (ruling (B)).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

describe('no invite link preview exists yet (so nothing draws a paper card unflat there)', () => {
  it('no backend file writes og:image (lodging.py reads other sites’ tags)', () => {
    const hits = walk(join(ROOT, 'backend/app')).filter((f) => f.endsWith('.py') && !f.endsWith(join('routers', 'lodging.py')))
      .filter((f) => /og:image/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
  it('no shipped page declares og:image', () => {
    const pages = ['hostv2/index.html', 'public/index.html'].map((f) => join(ROOT, f)).filter(existsSync);
    expect(pages.length).toBeGreaterThan(0);
    pages.forEach((f) => expect(readFileSync(f, 'utf8')).not.toMatch(/og:image/));
  });
});

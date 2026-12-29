// The invite page's email line is lib/api/guestMessages emailSavedLine, never its own "Saved." (audit 12/19 re-review, R2-4).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const page = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'GuestAskV2.jsx'), 'utf8');

describe('saving the email choice', () => {
  it('says what the shared line says for that choice', () => {
    expect(page).toContain('setNote(emailSavedLine(optIn && Boolean(email.trim())))');
    expect(page).not.toContain("setNote('Saved.')");
  });
});

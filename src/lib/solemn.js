// ─── IS THIS A DAY THAT NEEDS A GENTLER VOICE? ────────────────────────────────
//
// Extracted from HostShellV2 (2026-07-30) because the shell knew and the shared copy
// engine did not — the same "capability exists but never reaches the consumer" shape
// this codebase keeps paying for.
//
// What it cost while it lived in one file: `planHeroCopy` is event-type-agnostic, so a
// repast four days out rendered, verbatim, to a family that had just buried someone:
//
//   "Settle: Who provides the food."
//   "2 decisions are past their easy window — this one first.
//    The spread and shopping list size from them."
//
// Both halves are wrong, and repast.js — same repo, researched, `verificationStatus:
// 'researched'` — says why in its own culturalContext: "The heart of the tradition is
// that the family does NOT cook — a church, repast committee, or neighbors carry the
// meal." So the app scolded a grieving family for being late to accept food their
// church was already bringing, and told them to go shopping.
//
// The repast author could not have prevented it. There is no `when`, `weight`, or
// `emotionalWeight` that reaches a global copy string. That is the argument for a
// shared capability rather than 39 independent authors, made by the codebase itself.
//
// Kept as a PURE predicate with no React and no event mutation so both the shell and
// the copy engine read one derivation.

// THE ONE MOURNING FLAG (12/30/2026). Every outward text and every quiet screen asks
// this, never its own word list; the words live in griefWords.mjs. It reads the saved
// type and name, which every guest, vendor and email payload already carries.
//
// Repast is a real, fully-authored somber playbook (repast.js), not a guess. Feeds the
// parity kit's `tone="solemn"`. See parity/MANIFEST.md fast-follow #1.
import { griefIn } from './griefWords.mjs';

export function isSolemnEvent(event) {
  try { return !!(griefIn(event && event.type) || griefIn(event && event.name)); }
  catch { return false; }
}

// A WORK EVENT IS THANKED LIKE ONE (owner, 2.9, 12/31/2026).
const WORK_TYPES = new Set(['Board Meeting', 'Conference', 'Client Dinner', 'Team Retreat']);
export function isWorkEvent(event) { return WORK_TYPES.has(String((event && event.type) || '')); }

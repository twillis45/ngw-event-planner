// ESM re-export of the engine + canonical taxonomy resolvers. The engine lives in
// eventSolve.mjs (real ESM, node-loadable). React/webpack surfaces import the named
// bindings from here; nothing in the engine uses CJS module.exports, so the prod
// bundle never hits the "ES Modules may not assign module.exports" runtime guard.
import { setCoiReader } from './eventSolve.mjs';
import { coiNothingToCollect } from './vendorIntelligence';
export {
  enginePreview,
  familyFor,
  GRAPHS,
  completionFromEvent,
  EVENT_TAXONOMY,
  resolveCanonicalType,
  GENERIC_GATHERING_WORDS, NO_PLAN_OCCASIONS,
  griefGatheringFor,
  intakeFamilyFor,
  budgetFamilyFor,
  solveFamilyFor,
  budgetShareFamilyFor,
  recordKindFor,
  curatedRosterKeyFor,
  culturalFlagFor,
} from './eventSolve.mjs';

// The solver asks the one certificate reader (batch 2 item 21).
setCoiReader(coiNothingToCollect);


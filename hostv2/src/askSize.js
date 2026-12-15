// ─── THE NEXT-STEP HEADLINE'S SIZE, BY HOW LONG IT IS (owner 12/15/2026, "just deal with the size") ─────────────
// The headline is the step's own label, word for word, and a label can run 440 characters. It was set at one fixed
// display size (36 to 52px by screen) however long it was, so a 242-character label ran 8 to 13 lines and pushed
// "N days late" and the keys off the first screen. This is the ONE place that decides the size: by character count,
// in tiers, each a type token that already exists in neuTokens.json (heroTitle 30, ask 24, count 20). Tier 0 is today's
// size, untouched. Never below `count` (20px, Apple's Title 3): the floor of a readable headline. Both looks and both
// themes read this; no stylesheet carries a number. TEXT IS NEVER CHANGED OR CLAMPED: only the size steps down.
import TOK from './neuTokens.json';

// [longest label this tier holds, the type token it is set in; null = today's size]
export const ASK_TIERS = [[40, null], [90, 'heroTitle'], [160, 'ask'], [Infinity, 'count']];

export const askTier = (text) => {
  const n = String(text == null ? '' : text).trim().length;
  return ASK_TIERS.findIndex(([max]) => n <= max);
};

/** The headline's size in px for this tier, or null for today's size. */
export const askSizePx = (tier) => {
  const key = ASK_TIERS[tier] && ASK_TIERS[tier][1];
  return key ? TOK.type[key] : null;
};

// Props for the headline element. The size is set inline with !important because several shell rules set the
// ask's size with !important of their own (the sidebar shell, the new shell); an inline !important is the one
// declaration none of them can outrank, so one mechanism covers every look, theme and screen.
export const askSizeProps = (text) => {
  const tier = askTier(text);
  const px = askSizePx(tier);
  return {
    'data-ask-tier': tier,
    ref: (el) => {
      if (!el) return;
      if (px) el.style.setProperty('font-size', px + 'px', 'important');
      else el.style.removeProperty('font-size');
    },
  };
};

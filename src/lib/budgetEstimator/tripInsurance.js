// Travel insurance, as a share of what the HOST has already entered as prepaid.
// One sourced rule (moneyProvenance 'budget.tripInsurancePct'), no band of our
// own: with nothing entered there is nothing to take a share of, and the answer
// is null, never a guess. Same path as every other event: estimator folder,
// provenance keys, the mandatory est. marker via moneyDisclosure.
export const TRIP_INSURANCE_SHARE = { low: 0.04, high: 0.10 };

export function tripInsuranceRange(prepaid) {
  const n = Number(prepaid);
  if (!Number.isFinite(n) || n <= 0) return null;
  return {
    low: Math.round(n * TRIP_INSURANCE_SHARE.low),
    high: Math.round(n * TRIP_INSURANCE_SHARE.high),
    provenanceKeys: ['budget.tripInsurancePct'],
  };
}

// The per-meal factors the Impact page has always used, shared with the estimator.
export const impactFor = (meals) => ({
  co2AvoidedKg: Math.round(meals * 2.5),
  waterSavedL: Math.round(meals * 140),
  landfillDivertedKg: Math.round(meals * 0.85)
});

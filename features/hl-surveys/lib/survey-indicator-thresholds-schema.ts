/**
 * Configurable thresholds for survey KPI banding (staff theme cards + HL overview).
 * Persisted client-side (Zustand + localStorage) until an org-wide API exists.
 */

export type LikertBandThresholds = {
  /**
   * Mean strictly below this → 要改善 (bad).
   * Standard default: 3 (i.e. [1, 3)).
   */
  badBelow: number;
  /**
   * Mean at or above this → 良好 (good). Between badBelow and goodFrom → 標準.
   * Standard default: 4.
   */
  goodFrom: number;
};

export type IdealRealityGapThresholds = {
  /** mean(Q1) − mean(Q2) at or below this → 良好. */
  goodAtMost: number;
  /** Gap at or below this (and above good band) → 標準; above → 要改善. */
  normalAtMost: number;
};

export type LowMotivationWarningThresholds = {
  /**
   * Share = warningCount / validQ11. At or above this → 要改善 for the warning card.
   * Default 0.1 = 10%.
   */
  badShareFrom: number;
};

export type SurveyIndicatorThresholdsV1 = {
  version: 1;
  staffThemeLikert: LikertBandThresholds;
  hlManagerLikert: LikertBandThresholds;
  hlIdealRealityGap: IdealRealityGapThresholds;
  hlLowMotivationWarning: LowMotivationWarningThresholds;
};

export const SURVEY_INDICATOR_THRESHOLDS_VERSION = 1 as const;

export const DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1: SurveyIndicatorThresholdsV1 = {
  version: SURVEY_INDICATOR_THRESHOLDS_VERSION,
  staffThemeLikert: { badBelow: 3, goodFrom: 4 },
  hlManagerLikert: { badBelow: 3, goodFrom: 4 },
  hlIdealRealityGap: { goodAtMost: 0.6, normalAtMost: 1.2 },
  hlLowMotivationWarning: { badShareFrom: 0.1 },
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function normalizeLikertBandThresholds(t: LikertBandThresholds): LikertBandThresholds {
  let badBelow = round2(clamp(t.badBelow, 1, 4.99));
  let goodFrom = round2(clamp(t.goodFrom, 1.01, 5));
  if (goodFrom <= badBelow) {
    goodFrom = round2(Math.min(5, badBelow + 0.01));
  }
  if (goodFrom <= badBelow) {
    badBelow = 2.99;
    goodFrom = 4;
  }
  return { badBelow, goodFrom };
}

export function normalizeIdealRealityGapThresholds(t: IdealRealityGapThresholds): IdealRealityGapThresholds {
  const goodAtMost = round2(clamp(t.goodAtMost, 0, 5));
  let normalAtMost = round2(clamp(t.normalAtMost, 0, 5));
  if (normalAtMost < goodAtMost) {
    normalAtMost = goodAtMost;
  }
  return { goodAtMost, normalAtMost };
}

export function normalizeLowMotivationWarningThresholds(
  t: LowMotivationWarningThresholds,
): LowMotivationWarningThresholds {
  const badShareFrom = round2(clamp(t.badShareFrom, 0.01, 0.99));
  return { badShareFrom };
}

export function normalizeSurveyIndicatorThresholdsV1(
  input: SurveyIndicatorThresholdsV1,
): SurveyIndicatorThresholdsV1 {
  return {
    version: SURVEY_INDICATOR_THRESHOLDS_VERSION,
    staffThemeLikert: normalizeLikertBandThresholds(input.staffThemeLikert),
    hlManagerLikert: normalizeLikertBandThresholds(input.hlManagerLikert),
    hlIdealRealityGap: normalizeIdealRealityGapThresholds(input.hlIdealRealityGap),
    hlLowMotivationWarning: normalizeLowMotivationWarningThresholds(input.hlLowMotivationWarning),
  };
}

export function isSurveyIndicatorThresholdsAtDefault(
  input: SurveyIndicatorThresholdsV1,
): boolean {
  const n = normalizeSurveyIndicatorThresholdsV1(input);
  const d = DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1;
  return (
    n.staffThemeLikert.badBelow === d.staffThemeLikert.badBelow &&
    n.staffThemeLikert.goodFrom === d.staffThemeLikert.goodFrom &&
    n.hlManagerLikert.badBelow === d.hlManagerLikert.badBelow &&
    n.hlManagerLikert.goodFrom === d.hlManagerLikert.goodFrom &&
    n.hlIdealRealityGap.goodAtMost === d.hlIdealRealityGap.goodAtMost &&
    n.hlIdealRealityGap.normalAtMost === d.hlIdealRealityGap.normalAtMost &&
    n.hlLowMotivationWarning.badShareFrom === d.hlLowMotivationWarning.badShareFrom
  );
}

/**
 * Three-band evaluation for HL overview KPIs (aligns with staff theme cards: 要改善 / 標準 / 良好).
 */

import type {
  IdealRealityGapThresholds,
  LikertBandThresholds,
  LowMotivationWarningThresholds,
} from "./survey-indicator-thresholds-schema";
import { DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1 } from "./survey-indicator-thresholds-schema";

export type HlOverviewBand = "empty" | "bad" | "normal" | "good";

/** Q9 / Q11 style averages: higher is better. */
export function classifyHlLikertAverageHigherBetter(
  value: number | null,
  likert: LikertBandThresholds = DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1.hlManagerLikert,
): HlOverviewBand {
  if (value === null || Number.isNaN(value)) {
    return "empty";
  }
  if (value < likert.badBelow) {
    return "bad";
  }
  if (value < likert.goodFrom) {
    return "normal";
  }
  return "good";
}

/** mean(Q1) − mean(Q2): smaller gap is better (vision vs penetration). */
export function classifyHlIdealRealityGap(
  gap: number | null,
  t: IdealRealityGapThresholds = DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1.hlIdealRealityGap,
): HlOverviewBand {
  if (gap === null || Number.isNaN(gap)) {
    return "empty";
  }
  if (gap <= t.goodAtMost) {
    return "good";
  }
  if (gap <= t.normalAtMost) {
    return "normal";
  }
  return "bad";
}

/** Q11 ≤ 2 count: lower share is better. */
export function classifyHlLowMotivationWarningBand(
  warningCount: number,
  validMotivationCount: number,
  t: LowMotivationWarningThresholds = DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1.hlLowMotivationWarning,
): HlOverviewBand {
  if (validMotivationCount <= 0) {
    return "empty";
  }
  if (warningCount <= 0) {
    return "good";
  }
  const share = warningCount / validMotivationCount;
  if (share < t.badShareFrom) {
    return "normal";
  }
  return "bad";
}

/**
 * Share of rows with a usable numeric Q11 vs the row count used as denominator.
 * Higher is better (more usable motivation responses in scope).
 */
export function classifyHlSurveyResponseParticipationBand(
  completedWithValidQ11: number,
  denominatorRows: number,
): HlOverviewBand {
  if (denominatorRows <= 0) {
    return "empty";
  }
  const pct = (completedWithValidQ11 / denominatorRows) * 100;
  if (pct >= 90) {
    return "good";
  }
  if (pct >= 70) {
    return "normal";
  }
  return "bad";
}

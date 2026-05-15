import type { HlAreaHeatmapCell, HlAreaHeatmapTone } from "./hl-area-kpi-heatmap";
import type { SurveyIndicatorThresholdsV1 } from "./survey-indicator-thresholds-schema";
import {
  STAFF_FACILITY_THEME_DEFS,
  classifyStaffFacilityThemeBand,
  type StaffFacilityThemeBand,
} from "./staff-facility-theme-groups";
import type { StaffAreaThemeTableRow, StaffFacilityThemeKey } from "./staff-area-theme-table";

export type { StaffFacilityThemeKey } from "./staff-area-theme-table";

export type StaffThemeRankEntry = {
  areaNameJa: string;
  scoreText: string;
  themeAvg: number;
};

export type StaffAreaHeatmapCell = HlAreaHeatmapCell & {
  themeKey: StaffFacilityThemeKey;
};

const THEME_AXIS_SHORT_JA: Readonly<Record<StaffFacilityThemeKey, string>> = {
  peers: "同僚",
  supervisor: "上司",
  culture: "組織文化",
  growth: "成長",
  motivation: "モチベ",
  mental_health: "メンタル",
};

const HEATMAP_THEME_AXIS: readonly {
  key: StaffFacilityThemeKey;
  axisLabelJa: string;
  metricTitleJa: string;
}[] = STAFF_FACILITY_THEME_DEFS.map((def) => ({
  key: def.key,
  axisLabelJa: THEME_AXIS_SHORT_JA[def.key],
  metricTitleJa: def.labelJa,
}));

function bandToTone(band: StaffFacilityThemeBand): HlAreaHeatmapTone {
  if (band === "empty") {
    return "empty";
  }
  return band;
}

function bandLabelJa(band: StaffFacilityThemeBand): string {
  switch (band) {
    case "good":
      return "良い";
    case "normal":
      return "標準";
    case "bad":
      return "危険";
    default:
      return "—";
  }
}

function formatThemeTooltipValue(avg: number | null): string {
  if (avg === null || Number.isNaN(avg)) {
    return "—";
  }
  return `${(Math.round(avg * 100) / 100).toFixed(2)} / 5`;
}

/**
 * One cell per (theme × area). Colors use the same Likert bands as staff theme KPI cards.
 */
export function buildStaffAreaHeatmapCells(
  rows: readonly StaffAreaThemeTableRow[],
  thresholds: SurveyIndicatorThresholdsV1,
): StaffAreaHeatmapCell[] {
  if (rows.length === 0) {
    return [];
  }
  const likert = thresholds.staffThemeLikert;
  const sortedAreas = [...rows].sort((a, b) => a.areaNameJa.localeCompare(b.areaNameJa, "ja"));
  const out: StaffAreaHeatmapCell[] = [];

  for (const def of HEATMAP_THEME_AXIS) {
    for (const row of sortedAreas) {
      const avg = row.themeAvg[def.key];
      const band = classifyStaffFacilityThemeBand(avg, likert);
      const tone = bandToTone(band);
      out.push({
        themeKey: def.key,
        metricJa: def.axisLabelJa,
        areaJa: row.areaNameJa,
        tone,
        tooltipTitleJa: `${row.areaNameJa} × ${def.metricTitleJa}`,
        tooltipDetailJa: `値: ${formatThemeTooltipValue(avg)} / 判定: ${bandLabelJa(band)}`,
      });
    }
  }

  return out;
}

export function buildStaffThemeRankings(
  rows: readonly StaffAreaThemeTableRow[],
  themeKey: StaffFacilityThemeKey,
  badBelow: number,
): { top3: StaffThemeRankEntry[]; warnings: StaffThemeRankEntry[] } {
  const scored = rows
    .filter((r) => {
      const v = r.themeAvg[themeKey];
      return v !== null && !Number.isNaN(v);
    })
    .map((r) => ({
      areaNameJa: r.areaNameJa,
      themeScore: r.themeAvg[themeKey] as number,
    }));

  const top3 = [...scored]
    .sort((a, b) => b.themeScore - a.themeScore)
    .slice(0, 3)
    .map((r) => ({
      areaNameJa: r.areaNameJa,
      scoreText: `${(Math.round(r.themeScore * 100) / 100).toFixed(2)} / 5`,
      themeAvg: r.themeScore,
    }));

  const warnings = scored
    .filter((r) => r.themeScore < badBelow - 1e-9)
    .sort((a, b) => a.themeScore - b.themeScore)
    .map((r) => ({
      areaNameJa: r.areaNameJa,
      scoreText: `${(Math.round(r.themeScore * 100) / 100).toFixed(2)} / 5`,
      themeAvg: r.themeScore,
    }));

  return { top3, warnings };
}

export function getStaffFacilityThemeLabelJa(themeKey: StaffFacilityThemeKey): string {
  const def = STAFF_FACILITY_THEME_DEFS.find((d) => d.key === themeKey);
  return def?.labelJa ?? themeKey;
}

export type StaffFacilityThemeInsightEntry = {
  themeKey: StaffFacilityThemeKey;
  labelJa: string;
  scoreText: string;
  themeAvg: number;
  previousScoreText?: string;
  previousThemeAvg?: number;
  deltaText?: string;
};

function formatThemeScoreText(avg: number): string {
  return `${(Math.round(avg * 100) / 100).toFixed(2)} / 5`;
}

function formatThemeDeltaText(delta: number): string {
  const rounded = Math.round(delta * 100) / 100;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(2)}`;
}

/** Themes at facility level that fall in the "bad" Likert band (need improvement). */
export function buildStaffFacilityWeakThemeEntries(
  themeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>>,
  thresholds: SurveyIndicatorThresholdsV1,
): StaffFacilityThemeInsightEntry[] {
  const likert = thresholds.staffThemeLikert;
  const out: StaffFacilityThemeInsightEntry[] = [];
  for (const def of STAFF_FACILITY_THEME_DEFS) {
    const avg = themeAvg[def.key];
    if (avg === null || Number.isNaN(avg)) {
      continue;
    }
    const band = classifyStaffFacilityThemeBand(avg, likert);
    if (band !== "bad") {
      continue;
    }
    out.push({
      themeKey: def.key,
      labelJa: def.labelJa,
      scoreText: formatThemeScoreText(avg),
      themeAvg: avg,
    });
  }
  return out.sort((a, b) => a.themeAvg - b.themeAvg);
}

/** Themes whose facility mean decreased vs the previous survey period. */
export function buildStaffFacilityDecreasedThemeEntries(
  currentThemeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>>,
  previousThemeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>> | null,
): StaffFacilityThemeInsightEntry[] {
  if (previousThemeAvg === null) {
    return [];
  }
  const out: StaffFacilityThemeInsightEntry[] = [];
  for (const def of STAFF_FACILITY_THEME_DEFS) {
    const current = currentThemeAvg[def.key];
    const previous = previousThemeAvg[def.key];
    if (
      current === null ||
      previous === null ||
      Number.isNaN(current) ||
      Number.isNaN(previous) ||
      current >= previous - 1e-9
    ) {
      continue;
    }
    const delta = current - previous;
    out.push({
      themeKey: def.key,
      labelJa: def.labelJa,
      scoreText: formatThemeScoreText(current),
      themeAvg: current,
      previousScoreText: formatThemeScoreText(previous),
      previousThemeAvg: previous,
      deltaText: formatThemeDeltaText(delta),
    });
  }
  return out.sort((a, b) => a.themeAvg - b.themeAvg);
}

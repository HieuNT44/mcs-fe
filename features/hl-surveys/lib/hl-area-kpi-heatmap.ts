import type { HlAreaPerformanceTableRow } from "./hl-area-performance-table";
import {
  classifyHlIdealRealityGap,
  classifyHlLikertAverageHigherBetter,
  classifyHlLowMotivationWarningBand,
  type HlOverviewBand,
} from "./hl-manager-overview-bands";
import type { SurveyIndicatorThresholdsV1 } from "./survey-indicator-thresholds-schema";

export type HlAreaHeatmapMetricKey = "motivation" | "growth" | "gap" | "warn";

/** Categorical color key for the heatmap (maps to fixed red / blue / light green / gray). */
export type HlAreaHeatmapTone = "good" | "normal" | "bad" | "empty";

export type HlAreaHeatmapCell = {
  metricJa: string;
  areaJa: string;
  tone: HlAreaHeatmapTone;
  tooltipTitleJa: string;
  tooltipDetailJa: string;
};

/** One row in HL area ranking tables (top / warning), with band for cell coloring. */
export type HlAreaMetricRankEntry = {
  areaNameJa: string;
  scoreText: string;
  band: HlOverviewBand;
};

function bandToTone(band: HlOverviewBand): HlAreaHeatmapTone {
  if (band === "empty") {
    return "empty";
  }
  return band;
}

function bandLabelJa(band: HlOverviewBand): string {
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

const HEATMAP_METRICS: readonly {
  key: HlAreaHeatmapMetricKey;
  /** Short X-axis label (heatmap-friendly, one line). */
  axisLabelJa: string;
  /** Full indicator name for tooltips (matches KPI card wording). */
  metricTitleJa: string;
}[] = [
  { key: "motivation", axisLabelJa: "意欲（Q11）", metricTitleJa: "全社意欲平均（5点満点）" },
  { key: "growth", axisLabelJa: "成長（Q9）", metricTitleJa: "成長実感（Q9）平均" },
  { key: "gap", axisLabelJa: "理想・現実差", metricTitleJa: "全体 理想・現実ギャップ" },
  { key: "warn", axisLabelJa: "要警戒（2以下）", metricTitleJa: "要警戒（意欲2以下）" },
];

function classifyCellTone(
  row: HlAreaPerformanceTableRow,
  key: HlAreaHeatmapMetricKey,
  thresholds: SurveyIndicatorThresholdsV1,
): HlOverviewBand {
  const lik = thresholds.hlManagerLikert;
  const gapT = thresholds.hlIdealRealityGap;
  const warnT = thresholds.hlLowMotivationWarning;

  switch (key) {
    case "motivation":
      return classifyHlLikertAverageHigherBetter(row.motivationAvg, lik);
    case "growth":
      return classifyHlLikertAverageHigherBetter(row.growthFeelingAvg, lik);
    case "gap":
      return classifyHlIdealRealityGap(row.idealGap, gapT);
    case "warn":
      return classifyHlLowMotivationWarningBand(row.alertCount, row.headcount, warnT);
    default:
      return "empty";
  }
}

function formatRawForTooltip(row: HlAreaPerformanceTableRow, key: HlAreaHeatmapMetricKey): string {
  switch (key) {
    case "motivation": {
      const v = row.motivationAvg;
      return v === null ? "—" : `${(Math.round(v * 100) / 100).toFixed(2)} / 5`;
    }
    case "growth": {
      const v = row.growthFeelingAvg;
      return v === null ? "—" : `${(Math.round(v * 100) / 100).toFixed(2)} / 5`;
    }
    case "gap": {
      const v = row.idealGap;
      return v === null ? "—" : `${(Math.round(v * 100) / 100).toFixed(2)} pt`;
    }
    case "warn":
      return `${String(row.alertCount)} 件（有効回答 ${String(row.headcount)} 名）`;
    default:
      return "—";
  }
}

/**
 * One cell per (metric × area). Colors follow the same three-band rules as the HL KPI cards
 * (Likert / gap / low-motivation thresholds).
 */
export function buildHlAreaHeatmapCells(
  rows: readonly HlAreaPerformanceTableRow[],
  thresholds: SurveyIndicatorThresholdsV1,
): HlAreaHeatmapCell[] {
  if (rows.length === 0) {
    return [];
  }
  const sortedAreas = [...rows].sort((a, b) => a.areaNameJa.localeCompare(b.areaNameJa, "ja"));
  const out: HlAreaHeatmapCell[] = [];

  for (const def of HEATMAP_METRICS) {
    for (const row of sortedAreas) {
      const band = classifyCellTone(row, def.key, thresholds);
      const tone = bandToTone(band);
      out.push({
        metricJa: def.axisLabelJa,
        areaJa: row.areaNameJa,
        tone,
        tooltipTitleJa: `${row.areaNameJa} × ${def.metricTitleJa}`,
        tooltipDetailJa: `値: ${formatRawForTooltip(row, def.key)} / 判定: ${bandLabelJa(band)}`,
      });
    }
  }

  return out;
}

function fixed2(n: number): string {
  return `${(Math.round(n * 100) / 100).toFixed(2)}`;
}

function metricRankScoreColumnTitleJa(key: HlAreaHeatmapMetricKey): string {
  switch (key) {
    case "motivation":
      return "意欲平均";
    case "growth":
      return "成長（Q9）平均";
    case "gap":
      return "ギャップ（pt）";
    case "warn":
      return "要警戒割合";
    default:
      return "値";
  }
}

export function getHlAreaInsightRankMetricTitleJa(key: HlAreaHeatmapMetricKey): string {
  const def = HEATMAP_METRICS.find((m) => m.key === key);
  return def?.metricTitleJa ?? key;
}

export function getHlAreaInsightRankScoreColumnTitleJa(key: HlAreaHeatmapMetricKey): string {
  return metricRankScoreColumnTitleJa(key);
}

export function getHlAreaInsightRankMetricSelectOptions(): readonly { value: HlAreaHeatmapMetricKey; label: string; title: string }[] {
  return HEATMAP_METRICS.map((m) => ({
    value: m.key,
    label: m.axisLabelJa,
    title: m.metricTitleJa,
  }));
}

/**
 * Top-3 and “warning” areas for the selected HL insight metric (same bands as the heatmap).
 */
export function buildHlAreaMetricRankings(
  rows: readonly HlAreaPerformanceTableRow[],
  metricKey: HlAreaHeatmapMetricKey,
  thresholds: SurveyIndicatorThresholdsV1,
): { top3: HlAreaMetricRankEntry[]; warnings: HlAreaMetricRankEntry[] } {
  const lik = thresholds.hlManagerLikert;
  const gapT = thresholds.hlIdealRealityGap;
  const warnT = thresholds.hlLowMotivationWarning;

  type Scored = { areaNameJa: string; sortKey: number; scoreText: string; band: HlOverviewBand };

  const scored: Scored[] = [];
  for (const r of rows) {
    switch (metricKey) {
      case "motivation": {
        const raw = r.motivationAvg;
        if (raw === null || Number.isNaN(raw)) {
          break;
        }
        scored.push({
          areaNameJa: r.areaNameJa,
          sortKey: raw,
          scoreText: `${fixed2(raw)} / 5`,
          band: classifyHlLikertAverageHigherBetter(raw, lik),
        });
        break;
      }
      case "growth": {
        const raw = r.growthFeelingAvg;
        if (raw === null || Number.isNaN(raw)) {
          break;
        }
        scored.push({
          areaNameJa: r.areaNameJa,
          sortKey: raw,
          scoreText: `${fixed2(raw)} / 5`,
          band: classifyHlLikertAverageHigherBetter(raw, lik),
        });
        break;
      }
      case "gap": {
        const raw = r.idealGap;
        if (raw === null || Number.isNaN(raw)) {
          break;
        }
        scored.push({
          areaNameJa: r.areaNameJa,
          sortKey: raw,
          scoreText: `${fixed2(raw)} pt`,
          band: classifyHlIdealRealityGap(raw, gapT),
        });
        break;
      }
      case "warn": {
        const pct = r.warnSharePct;
        if (pct === null || Number.isNaN(pct) || r.headcount <= 0) {
          break;
        }
        scored.push({
          areaNameJa: r.areaNameJa,
          sortKey: pct,
          scoreText: `${(Math.round(pct * 10) / 10).toFixed(1)}%`,
          band: classifyHlLowMotivationWarningBand(r.alertCount, r.headcount, warnT),
        });
        break;
      }
      default:
        break;
    }
  }

  let top3: HlAreaMetricRankEntry[];
  if (metricKey === "gap") {
    top3 = [...scored]
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(0, 3)
      .map((s) => ({ areaNameJa: s.areaNameJa, scoreText: s.scoreText, band: s.band }));
  } else if (metricKey === "warn") {
    top3 = [...scored]
      .sort((a, b) => a.sortKey - b.sortKey)
      .slice(0, 3)
      .map((s) => ({ areaNameJa: s.areaNameJa, scoreText: s.scoreText, band: s.band }));
  } else {
    top3 = [...scored]
      .sort((a, b) => b.sortKey - a.sortKey)
      .slice(0, 3)
      .map((s) => ({ areaNameJa: s.areaNameJa, scoreText: s.scoreText, band: s.band }));
  }

  let warnings: HlAreaMetricRankEntry[];
  if (metricKey === "motivation" || metricKey === "growth") {
    warnings = scored
      .filter((s) => s.sortKey < lik.badBelow - 1e-9)
      .sort((a, b) => a.sortKey - b.sortKey)
      .map((s) => ({ areaNameJa: s.areaNameJa, scoreText: s.scoreText, band: s.band }));
  } else if (metricKey === "gap") {
    warnings = scored
      .filter((s) => s.band === "bad")
      .sort((a, b) => b.sortKey - a.sortKey)
      .map((s) => ({ areaNameJa: s.areaNameJa, scoreText: s.scoreText, band: s.band }));
  } else {
    warnings = scored
      .filter((s) => s.band === "bad")
      .sort((a, b) => b.sortKey - a.sortKey)
      .map((s) => ({ areaNameJa: s.areaNameJa, scoreText: s.scoreText, band: s.band }));
  }

  return { top3, warnings };
}

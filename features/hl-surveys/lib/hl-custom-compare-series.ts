import type { FacilityRoster27Area, FacilityRoster27Facility } from "@/features/facilities";
import { facilityRoster27 } from "@/features/facilities";
import { HL_AREA_MGR_COMPARE_QUESTION_SHORT_JA } from "./hl-area-mgr-question-compare";
import { computeHlManagerQuestionMeans } from "./hl-manager-overview-metrics";
import {
  listHlSurveyRowsForRosterArea,
  listHlSurveyRowsForRosterFacility,
  type HlAreaPerformanceTableRow,
} from "./hl-area-performance-table";
import type { HlSurveyLoadedTable } from "../types";

export const HL_COMPARE_Q_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const FACILITY_COMPARE_PREFIX = "facility:" as const;

/** Unit separator inside encoded facility selection (unlikely in roster labels). */
const FACILITY_COMPARE_SEP = "\u001F";

export type HlCompareSelectionValue =
  | "company:avg"
  | "company:top_region"
  | "company:bottom_region"
  | "company:top_10pct_regions"
  | `area:${string}`
  | `facility:${string}`;

export type HlCompareFacilityScope = {
  rosterArea: FacilityRoster27Area;
  allRosterAreas: readonly FacilityRoster27Area[];
};

export function encodeHlFacilityCompareSelection(
  areaNameJa: string,
  facilityName: string,
): HlCompareSelectionValue {
  return `${FACILITY_COMPARE_PREFIX}${areaNameJa}${FACILITY_COMPARE_SEP}${facilityName}`;
}

export function resolveRosterFacilityByName(
  areaNameJa: string,
  facilityName: string,
  allRosterAreas: readonly FacilityRoster27Area[],
): { rosterArea: FacilityRoster27Area; facility: FacilityRoster27Facility } | null {
  const rosterArea = allRosterAreas.find((a) => a.areaNameJa === areaNameJa) ?? null;
  if (rosterArea === null) {
    return null;
  }
  const facility = rosterArea.facilities.find((f) => f.facilityName === facilityName) ?? null;
  if (facility === null) {
    return null;
  }
  return { rosterArea, facility };
}

export function tryParseHlFacilityCompareSelection(value: string): { areaNameJa: string; facilityName: string } | null {
  if (!value.startsWith(FACILITY_COMPARE_PREFIX)) {
    return null;
  }
  const rest = value.slice(FACILITY_COMPARE_PREFIX.length);
  const sepIdx = rest.indexOf(FACILITY_COMPARE_SEP);
  if (sepIdx <= 0 || sepIdx >= rest.length - 1) {
    return null;
  }
  return {
    areaNameJa: rest.slice(0, sepIdx),
    facilityName: rest.slice(sepIdx + FACILITY_COMPARE_SEP.length),
  };
}

export type HlCompareChartDatum = {
  question: string;
  series: string;
  mean: number;
  meanLabel: string;
  kind: "company" | "area";
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function compositeMeanQ1To9(means: Record<number, number | null>): number | null {
  const vals: number[] = [];
  for (const q of HL_COMPARE_Q_NUMBERS) {
    const v = means[q];
    if (v !== null && v !== undefined) {
      vals.push(v);
    }
  }
  if (vals.length === 0) {
    return null;
  }
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function formatMeanLabel(v: number | null): string {
  if (v === null) {
    return "—";
  }
  return round2(v).toFixed(2);
}

function meansToChartData(
  means: Record<number, number | null>,
  seriesLabel: string,
  kind: "company" | "area",
): HlCompareChartDatum[] {
  const out: HlCompareChartDatum[] = [];
  for (const q of HL_COMPARE_Q_NUMBERS) {
    const question = HL_AREA_MGR_COMPARE_QUESTION_SHORT_JA[q] ?? `Q${String(q)}`;
    const raw = means[q] ?? null;
    out.push({
      question,
      series: seriesLabel,
      mean: raw === null ? 0 : round2(raw),
      meanLabel: formatMeanLabel(raw),
      kind,
    });
  }
  return out;
}

type RankedArea = { row: HlAreaPerformanceTableRow; composite: number };

function rankAreasByQ1To9Composite(
  hlTable: HlSurveyLoadedTable,
  areaRows: readonly HlAreaPerformanceTableRow[],
): RankedArea[] {
  const ranked: RankedArea[] = [];
  for (const row of areaRows) {
    const subset = listHlSurveyRowsForRosterArea(
      hlTable.rows,
      hlTable.columnKeys,
      row.rosterArea,
      facilityRoster27.areas,
    );
    const means = computeHlManagerQuestionMeans(
      [...subset],
      hlTable.columnKeys,
      hlTable.columnTitles,
      [...HL_COMPARE_Q_NUMBERS],
    );
    const composite = compositeMeanQ1To9(means);
    if (composite !== null) {
      ranked.push({ row, composite });
    }
  }
  ranked.sort((a, b) => {
    if (b.composite !== a.composite) {
      return b.composite - a.composite;
    }
    return a.row.areaNameJa.localeCompare(b.row.areaNameJa, "ja");
  });
  return ranked;
}

/** Share of area count for the “top 10%” benchmark (ceil(n × fraction), at least 1). */
const TOP_PCT_AREA_FRACTION = 0.1;

export type HlCompareRegionContext = {
  top: HlAreaPerformanceTableRow | null;
  bottom: HlAreaPerformanceTableRow | null;
  /** Highest-ranked areas by Q1–Q9 composite; length = max(1, ceil(n × TOP_PCT_AREA_FRACTION)). */
  top10pct: readonly HlAreaPerformanceTableRow[];
};

/**
 * Single ranking pass: best/worst single area plus the top decile slice (for pooled means).
 */
export function resolveHlCompareRegionContext(
  hlTable: HlSurveyLoadedTable,
  areaRows: readonly HlAreaPerformanceTableRow[],
  topAreaFraction: number = TOP_PCT_AREA_FRACTION,
): HlCompareRegionContext {
  const ranked = rankAreasByQ1To9Composite(hlTable, areaRows);
  if (ranked.length === 0) {
    return { top: null, bottom: null, top10pct: [] };
  }
  const top = ranked[0]?.row ?? null;
  const bottom = ranked[ranked.length - 1]?.row ?? null;
  const k = Math.max(1, Math.ceil(ranked.length * topAreaFraction));
  const top10pct = ranked.slice(0, k).map((r) => r.row);
  return { top, bottom, top10pct };
}

export function buildHlCompareChartDataForSelection(
  hlTable: HlSurveyLoadedTable,
  areaRows: readonly HlAreaPerformanceTableRow[],
  value: HlCompareSelectionValue,
  regionCtx: HlCompareRegionContext,
  facilityScope?: HlCompareFacilityScope | null,
): { labelJa: string; kind: "company" | "area"; data: HlCompareChartDatum[] } {
  const { columnKeys, columnTitles, rows } = hlTable;
  const parsedFacility = tryParseHlFacilityCompareSelection(String(value));
  if (parsedFacility !== null) {
    if (facilityScope === undefined || facilityScope === null) {
      return { labelJa: parsedFacility.facilityName, kind: "area", data: [] };
    }
    const resolved = resolveRosterFacilityByName(
      parsedFacility.areaNameJa,
      parsedFacility.facilityName,
      facilityScope.allRosterAreas,
    );
    if (resolved === null) {
      return { labelJa: parsedFacility.facilityName, kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterFacility(
      rows,
      columnKeys,
      resolved.rosterArea,
      resolved.facility,
      facilityScope.allRosterAreas,
    );
    const means = computeHlManagerQuestionMeans([...subset], columnKeys, columnTitles, [...HL_COMPARE_Q_NUMBERS]);
    const labelJa = resolved.facility.facilityName;
    return { labelJa, kind: "area", data: meansToChartData(means, labelJa, "area") };
  }
  if (value === "company:avg") {
    const means = computeHlManagerQuestionMeans([...rows], columnKeys, columnTitles, [...HL_COMPARE_Q_NUMBERS]);
    const labelJa = "全社平均";
    return { labelJa, kind: "company", data: meansToChartData(means, labelJa, "company") };
  }
  if (value === "company:top_region") {
    const top = regionCtx.top;
    if (top === null) {
      return { labelJa: "全社内・最高エリア", kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterArea(rows, columnKeys, top.rosterArea, facilityRoster27.areas);
    const means = computeHlManagerQuestionMeans([...subset], columnKeys, columnTitles, [...HL_COMPARE_Q_NUMBERS]);
    const labelJa = `全社内・最高（${top.areaNameJa}）`;
    return { labelJa, kind: "area", data: meansToChartData(means, labelJa, "area") };
  }
  if (value === "company:bottom_region") {
    const bottom = regionCtx.bottom;
    if (bottom === null) {
      return { labelJa: "全社内・最低エリア", kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterArea(rows, columnKeys, bottom.rosterArea, facilityRoster27.areas);
    const means = computeHlManagerQuestionMeans([...subset], columnKeys, columnTitles, [...HL_COMPARE_Q_NUMBERS]);
    const labelJa = `全社内・最低（${bottom.areaNameJa}）`;
    return { labelJa, kind: "area", data: meansToChartData(means, labelJa, "area") };
  }
  if (value === "company:top_10pct_regions") {
    const sliceRows = regionCtx.top10pct;
    if (sliceRows.length === 0) {
      return { labelJa: "全社内・上位10%", kind: "company", data: [] };
    }
    const pooled: HlSurveyLoadedTable["rows"] = [];
    for (const r of sliceRows) {
      pooled.push(
        ...listHlSurveyRowsForRosterArea(rows, columnKeys, r.rosterArea, facilityRoster27.areas),
      );
    }
    const means = computeHlManagerQuestionMeans([...pooled], columnKeys, columnTitles, [...HL_COMPARE_Q_NUMBERS]);
    const labelJa = `全社内・上位10%（${String(sliceRows.length)}エリア合算）`;
    return { labelJa, kind: "company", data: meansToChartData(means, labelJa, "company") };
  }
  if (value.startsWith("area:")) {
    const name = value.slice("area:".length);
    const row = areaRows.find((r) => r.areaNameJa === name) ?? null;
    if (row === null) {
      return { labelJa: name, kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterArea(rows, columnKeys, row.rosterArea, facilityRoster27.areas);
    const means = computeHlManagerQuestionMeans([...subset], columnKeys, columnTitles, [...HL_COMPARE_Q_NUMBERS]);
    const labelJa = `${row.areaNameJa}平均`;
    return { labelJa, kind: "area", data: meansToChartData(means, labelJa, "area") };
  }
  return { labelJa: String(value), kind: "area", data: [] };
}

export function isHlCompareSelectionValue(raw: string): raw is HlCompareSelectionValue {
  if (
    raw === "company:avg" ||
    raw === "company:top_region" ||
    raw === "company:bottom_region" ||
    raw === "company:top_10pct_regions"
  ) {
    return true;
  }
  if (raw.startsWith("area:")) {
    return true;
  }
  return tryParseHlFacilityCompareSelection(raw) !== null;
}

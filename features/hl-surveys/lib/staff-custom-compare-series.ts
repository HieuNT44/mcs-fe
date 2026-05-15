import type { FacilityRoster27Area } from "@/features/facilities";
import { facilityRoster27 } from "@/features/facilities";

import {
  listHlSurveyRowsForRosterArea,
  listHlSurveyRowsForRosterFacility,
} from "./hl-area-performance-table";
import { computeHlSurveyQuestionAverages } from "./hl-survey-column-averages";
import type {
  HlCompareChartDatum,
  HlCompareFacilityScope,
  HlCompareSelectionValue,
} from "./hl-custom-compare-series";
import {
  resolveRosterFacilityByName,
  tryParseHlFacilityCompareSelection,
} from "./hl-custom-compare-series";
import type { StaffAreaThemeTableRow, StaffFacilityThemeKey } from "./staff-area-theme-table";
import { buildStaffFacilityThemeAvgFromRows } from "./staff-area-theme-table";
import { STAFF_FACILITY_THEME_DEFS } from "./staff-facility-theme-groups";
import type { HlSurveyLoadedTable } from "../types";

/** Short axis labels for staff theme comparison charts (6 themes). */
export const STAFF_COMPARE_THEME_LABEL_JA: Readonly<Record<StaffFacilityThemeKey, string>> = {
  peers: "同僚",
  supervisor: "上司",
  culture: "組織文化",
  growth: "成長",
  motivation: "モチベ",
  mental_health: "メンタル",
};

const TOP_PCT_AREA_FRACTION = 0.1;

export type StaffCompareRegionContext = {
  top: StaffAreaThemeTableRow | null;
  bottom: StaffAreaThemeTableRow | null;
  top10pct: readonly StaffAreaThemeTableRow[];
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatMeanLabel(v: number | null): string {
  if (v === null) {
    return "—";
  }
  return round2(v).toFixed(2);
}

function compositeStaffThemeMean(themeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>>): number | null {
  const vals: number[] = [];
  for (const def of STAFF_FACILITY_THEME_DEFS) {
    const v = themeAvg[def.key];
    if (v !== null && v !== undefined && !Number.isNaN(v)) {
      vals.push(v);
    }
  }
  if (vals.length === 0) {
    return null;
  }
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function themeAvgToChartData(
  themeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>>,
  kind: "company" | "area",
): HlCompareChartDatum[] {
  const out: HlCompareChartDatum[] = [];
  for (const def of STAFF_FACILITY_THEME_DEFS) {
    const question = STAFF_COMPARE_THEME_LABEL_JA[def.key];
    const raw = themeAvg[def.key] ?? null;
    out.push({
      question,
      series: "",
      mean: raw === null ? 0 : round2(raw),
      meanLabel: formatMeanLabel(raw),
      kind,
    });
  }
  return out;
}

type RankedStaffArea = { row: StaffAreaThemeTableRow; composite: number };

function rankStaffAreasByThemeComposite(
  staffAreaRows: readonly StaffAreaThemeTableRow[],
): RankedStaffArea[] {
  const ranked: RankedStaffArea[] = [];
  for (const row of staffAreaRows) {
    const composite = compositeStaffThemeMean(row.themeAvg);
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

export function resolveStaffCompareRegionContext(
  staffAreaRows: readonly StaffAreaThemeTableRow[],
  topAreaFraction: number = TOP_PCT_AREA_FRACTION,
): StaffCompareRegionContext {
  const ranked = rankStaffAreasByThemeComposite(staffAreaRows);
  if (ranked.length === 0) {
    return { top: null, bottom: null, top10pct: [] };
  }
  const top = ranked[0]?.row ?? null;
  const bottom = ranked[ranked.length - 1]?.row ?? null;
  const k = Math.max(1, Math.ceil(ranked.length * topAreaFraction));
  const top10pct = ranked.slice(0, k).map((r) => r.row);
  return { top, bottom, top10pct };
}

function themeAvgFromSurveySubset(
  staffTable: HlSurveyLoadedTable,
  subset: HlSurveyLoadedTable["rows"],
): Readonly<Record<StaffFacilityThemeKey, number | null>> {
  if (subset.length === 0) {
    const empty = {} as Record<StaffFacilityThemeKey, number | null>;
    for (const def of STAFF_FACILITY_THEME_DEFS) {
      empty[def.key] = null;
    }
    return empty;
  }
  return buildStaffFacilityThemeAvgFromRows(subset, staffTable.columnKeys, staffTable.columnTitles);
}

export function buildStaffCompareChartDataForSelection(
  staffTable: HlSurveyLoadedTable,
  staffAreaRows: readonly StaffAreaThemeTableRow[],
  value: HlCompareSelectionValue,
  regionCtx: StaffCompareRegionContext,
  facilityScope?: HlCompareFacilityScope | null,
): { labelJa: string; kind: "company" | "area"; data: HlCompareChartDatum[] } {
  const { columnKeys, columnTitles, rows } = staffTable;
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
    const themeAvg = themeAvgFromSurveySubset(staffTable, subset);
    const labelJa = resolved.facility.facilityName;
    return { labelJa, kind: "area", data: themeAvgToChartData(themeAvg, "area") };
  }
  if (value === "company:avg") {
    const themeAvg = themeAvgFromSurveySubset(staffTable, [...rows]);
    return { labelJa: "全社平均", kind: "company", data: themeAvgToChartData(themeAvg, "company") };
  }
  if (value === "company:top_region") {
    const top = regionCtx.top;
    if (top === null) {
      return { labelJa: "全社内・最高エリア", kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterArea(rows, columnKeys, top.rosterArea, facilityRoster27.areas);
    const themeAvg = themeAvgFromSurveySubset(staffTable, subset);
    const labelJa = `全社内・最高（${top.areaNameJa}）`;
    return { labelJa, kind: "area", data: themeAvgToChartData(themeAvg, "area") };
  }
  if (value === "company:bottom_region") {
    const bottom = regionCtx.bottom;
    if (bottom === null) {
      return { labelJa: "全社内・最低エリア", kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterArea(rows, columnKeys, bottom.rosterArea, facilityRoster27.areas);
    const themeAvg = themeAvgFromSurveySubset(staffTable, subset);
    const labelJa = `全社内・最低（${bottom.areaNameJa}）`;
    return { labelJa, kind: "area", data: themeAvgToChartData(themeAvg, "area") };
  }
  if (value === "company:top_10pct_regions") {
    const sliceRows = regionCtx.top10pct;
    if (sliceRows.length === 0) {
      return { labelJa: "全社内・上位10%", kind: "company", data: [] };
    }
    const pooled: HlSurveyLoadedTable["rows"] = [];
    for (const r of sliceRows) {
      pooled.push(...listHlSurveyRowsForRosterArea(rows, columnKeys, r.rosterArea, facilityRoster27.areas));
    }
    const themeAvg = themeAvgFromSurveySubset(staffTable, pooled);
    const labelJa = `全社内・上位10%（${String(sliceRows.length)}エリア合算）`;
    return { labelJa, kind: "company", data: themeAvgToChartData(themeAvg, "company") };
  }
  if (value.startsWith("area:")) {
    const name = value.slice("area:".length);
    const row = staffAreaRows.find((r) => r.areaNameJa === name) ?? null;
    if (row === null) {
      return { labelJa: name, kind: "area", data: [] };
    }
    const subset = listHlSurveyRowsForRosterArea(rows, columnKeys, row.rosterArea, facilityRoster27.areas);
    const themeAvg = themeAvgFromSurveySubset(staffTable, subset);
    const labelJa = `${row.areaNameJa}平均`;
    return { labelJa, kind: "area", data: themeAvgToChartData(themeAvg, "area") };
  }
  return { labelJa: String(value), kind: "area", data: [] };
}

import type { FacilityRoster27Area } from "@/features/facilities";

import { filterHlSurveyRowsToSingleRosterFacility, listHlSurveyRowsForRosterArea } from "./hl-area-performance-table";
import { computeHlSurveyQuestionAverages } from "./hl-survey-column-averages";
import { STAFF_FACILITY_THEME_DEFS, computeStaffFacilityThemeSummaries } from "./staff-facility-theme-groups";
import type { HlSurveyDocumentTableRow } from "../types";

export type StaffFacilityThemeKey = (typeof STAFF_FACILITY_THEME_DEFS)[number]["key"];

export type StaffAreaThemeTableRow = {
  key: string;
  areaNameJa: string;
  rosterArea: FacilityRoster27Area;
  dataRowCount: number;
  /** Theme means on the same 5-point scale as division staff KPI cards. */
  themeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>>;
};

/** One anonymized staff respondent (ホーム長 view); Y-axis label is スタッフ{n}. */
export type StaffAnonymousEmployeeThemeRow = {
  key: string;
  labelJa: string;
  dataRowCount: number;
  themeAvg: Readonly<Record<StaffFacilityThemeKey, number | null>>;
};

function emptyThemeAvgRecord(): Record<StaffFacilityThemeKey, number | null> {
  const out = {} as Record<StaffFacilityThemeKey, number | null>;
  for (const def of STAFF_FACILITY_THEME_DEFS) {
    out[def.key] = null;
  }
  return out;
}

function themeAvgFromSurveyRows(
  subset: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): Record<StaffFacilityThemeKey, number | null> {
  const themeAvg = emptyThemeAvgRecord();
  if (subset.length === 0) {
    return themeAvg;
  }
  const averages = computeHlSurveyQuestionAverages([...subset], columnKeys, columnTitles, "facility_staff");
  const summaries = computeStaffFacilityThemeSummaries(averages, columnKeys.length);
  for (const s of summaries) {
    themeAvg[s.key as StaffFacilityThemeKey] = s.average;
  }
  return themeAvg;
}

/** Facility-level theme means from all staff survey rows in the table (pre-scoped to one facility). */
export function buildStaffFacilityThemeAvgFromRows(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): Readonly<Record<StaffFacilityThemeKey, number | null>> {
  return themeAvgFromSurveyRows(dataRows, columnKeys, columnTitles);
}

/**
 * One row per survey respondent at a facility; labels are スタッフ1, スタッフ2, … (no personal names).
 * Expects `dataRows` already scoped to a single facility.
 */
export function buildStaffAnonymousEmployeeThemeRows(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): StaffAnonymousEmployeeThemeRow[] {
  if (dataRows.length === 0 || columnKeys.length === 0) {
    return [];
  }
  return dataRows.map((row, idx) => {
    const n = idx + 1;
    return {
      key: `anonymous-staff-${n}`,
      labelJa: `スタッフ${n}`,
      dataRowCount: 1,
      themeAvg: themeAvgFromSurveyRows([row], columnKeys, columnTitles),
    };
  });
}

/** Map anonymous staff rows into the shape consumed by the staff area heatmap builder. */
export function mapStaffAnonymousRowsToAreaThemeRows(
  rows: readonly StaffAnonymousEmployeeThemeRow[],
  rosterArea: FacilityRoster27Area,
): StaffAreaThemeTableRow[] {
  return rows.map((r) => ({
    key: r.key,
    areaNameJa: r.labelJa,
    rosterArea,
    dataRowCount: r.dataRowCount,
    themeAvg: r.themeAvg,
  }));
}

/**
 * One row per roster area: staff survey theme means for rows whose area cell matches
 * the roster (same matching rules as the HL area performance table).
 */
export function buildStaffAreaThemeTableRows(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  areas: readonly FacilityRoster27Area[],
): StaffAreaThemeTableRow[] {
  const areaKey = columnKeys[1];
  if (areaKey === undefined || areas.length === 0) {
    return [];
  }

  return areas
    .map((rosterArea) => {
      const subset = listHlSurveyRowsForRosterArea(dataRows, columnKeys, rosterArea, areas);
      const dataRowCount = subset.length;
      const themeAvg = emptyThemeAvgRecord();
      if (subset.length === 0) {
        return {
          key: rosterArea.areaNameJa,
          areaNameJa: rosterArea.areaNameJa,
          rosterArea,
          dataRowCount,
          themeAvg,
        };
      }
      const averages = computeHlSurveyQuestionAverages(subset, columnKeys, columnTitles, "facility_staff");
      const summaries = computeStaffFacilityThemeSummaries(averages, columnKeys.length);
      for (const s of summaries) {
        themeAvg[s.key as StaffFacilityThemeKey] = s.average;
      }
      return {
        key: rosterArea.areaNameJa,
        areaNameJa: rosterArea.areaNameJa,
        rosterArea,
        dataRowCount,
        themeAvg,
      };
    })
    .filter((row) => row.dataRowCount > 0);
}

/**
 * One row per roster facility in a single area: staff theme means from survey rows in that area.
 */
export function buildStaffFacilityThemeTableRowsInRosterArea(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  rosterArea: FacilityRoster27Area,
  allRosterAreas: readonly FacilityRoster27Area[],
): StaffAreaThemeTableRow[] {
  const pool = listHlSurveyRowsForRosterArea(dataRows, columnKeys, rosterArea, allRosterAreas);
  if (columnKeys[2] === undefined) {
    return [];
  }
  const perFacility = rosterArea.facilities.flatMap((fac) => {
    const sub = filterHlSurveyRowsToSingleRosterFacility(pool, columnKeys, fac);
    if (sub.length === 0) {
      return [];
    }
    const themeAvg = emptyThemeAvgRecord();
    const averages = computeHlSurveyQuestionAverages(sub, columnKeys, columnTitles, "facility_staff");
    const summaries = computeStaffFacilityThemeSummaries(averages, columnKeys.length);
    for (const s of summaries) {
      themeAvg[s.key as StaffFacilityThemeKey] = s.average;
    }
    return [
      {
        key: `${rosterArea.areaNameJa}:${fac.facilityName}`,
        areaNameJa: fac.facilityName,
        rosterArea,
        dataRowCount: sub.length,
        themeAvg,
      },
    ];
  });
  if (perFacility.length > 0) {
    return perFacility;
  }
  if (pool.length === 0) {
    return [];
  }
  // Pool has rows but none matched roster facility names (CSV vs roster); show one area-aggregate row.
  const themeAvg = emptyThemeAvgRecord();
  const averages = computeHlSurveyQuestionAverages(pool, columnKeys, columnTitles, "facility_staff");
  const summaries = computeStaffFacilityThemeSummaries(averages, columnKeys.length);
  for (const s of summaries) {
    themeAvg[s.key as StaffFacilityThemeKey] = s.average;
  }
  return [
    {
      key: `${rosterArea.areaNameJa}:__area_aggregate__`,
      areaNameJa: `${rosterArea.areaNameJa}（エリア合算）`,
      rosterArea,
      dataRowCount: pool.length,
      themeAvg,
    },
  ];
}

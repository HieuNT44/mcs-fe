import type { FacilityRoster27Area, FacilityRoster27Facility } from "@/features/facilities";

import { computeHlManagerOverviewMetrics, findHlManagerQuestionColumnKey } from "./hl-manager-overview-metrics";
import { formatHlSurveyQ10Cell } from "./hl-survey-q10-display-ja";
import type { HlSurveyDocumentTableRow, HlSurveyLoadedTable } from "../types";

export type HlAreaPerformanceTableRow = {
  key: string;
  areaNameJa: string;
  rosterArea: FacilityRoster27Area;
  headcount: number;
  /** Rows in this area (survey lines), used for participation rate. */
  dataRowCount: number;
  motivationAvg: number | null;
  growthFeelingAvg: number | null;
  idealGap: number | null;
  alertCount: number;
  /** 0–100 when headcount > 0. */
  warnSharePct: number | null;
  /** 0–100: valid Q11 / area row count. */
  participationPct: number | null;
  topIssueJa: string;
};

function areaMatchLabels(area: FacilityRoster27Area): readonly string[] {
  const labels = new Set<string>();
  labels.add(area.areaNameJa.trim());
  const parts = area.sectionTitle.split("/").map((part) => part.trim()).filter((p) => p !== "");
  for (const p of parts) {
    labels.add(p);
  }
  // HL seed CSV often uses "Tokyo/Kanagawa #1" while roster splits the English title as two segments.
  if (parts.length >= 2) {
    labels.add(`${parts[0]}/${parts[1]}`);
  }
  return [...labels];
}

/** Normalize survey / roster area text (full-width digits → half-width, etc.). */
function normalizeAreaMatchKey(raw: string): string {
  return raw.normalize("NFKC").trim();
}

const AREA_SUFFIX = "エリア";

/**
 * Survey answers often use 「…エリア」 while roster rows may omit the suffix; digits may be 全角/半角.
 * Build a small set of equivalent tokens for set intersection matching.
 */
function areaMatchTokenVariants(label: string): Set<string> {
  const out = new Set<string>();
  const n = normalizeAreaMatchKey(label);
  if (n === "") {
    return out;
  }
  out.add(n);
  if (n.endsWith(AREA_SUFFIX)) {
    out.add(n.slice(0, n.length - AREA_SUFFIX.length));
  } else {
    out.add(`${n}${AREA_SUFFIX}`);
  }
  return out;
}

function rosterAreaMatchTokens(area: FacilityRoster27Area): Set<string> {
  const out = new Set<string>();
  for (const label of areaMatchLabels(area)) {
    for (const t of areaMatchTokenVariants(label)) {
      out.add(t);
    }
  }
  return out;
}

function rowMatchesArea(area: FacilityRoster27Area, areaCell: string): boolean {
  const cellTokens = areaMatchTokenVariants(areaCell);
  if (cellTokens.size === 0) {
    return false;
  }
  const rosterTokens = rosterAreaMatchTokens(area);
  for (const c of cellTokens) {
    if (rosterTokens.has(c)) {
      return true;
    }
  }
  return false;
}

/** Normalize facility labels for roster ↔ survey matching (NFKC, spaces, underscores). */
function normalizeFacilityMatchKey(raw: string): string {
  return raw.normalize("NFKC").trim().replace(/\s+/g, " ").replace(/_/g, "");
}

/** Longest roster names first so suffix checks prefer specific facilities. */
function rosterFacilityNamesForMatch(rosterArea: FacilityRoster27Area): string[] {
  const names = rosterArea.facilities
    .map((f) => normalizeFacilityMatchKey(f.facilityName))
    .filter((n) => n !== "");
  names.sort((a, b) => b.length - a.length);
  return names;
}

/**
 * Keep survey rows whose Facility column matches a facility on the roster area list
 * (exact or suffix match after normalization — e.g. survey "GH札幌福住" vs roster "札幌福住").
 */
export function filterHlSurveyRowsToRosterFacilities(
  rows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  rosterArea: FacilityRoster27Area,
): HlSurveyDocumentTableRow[] {
  const facilityKey = columnKeys[2];
  const suffixes = rosterFacilityNamesForMatch(rosterArea);
  if (facilityKey === undefined || suffixes.length === 0) {
    return [...rows];
  }
  return rows.filter((row) => {
    const cell = normalizeFacilityMatchKey(String(row[facilityKey] ?? ""));
    if (cell === "") {
      return false;
    }
    for (const suf of suffixes) {
      if (cell === suf || cell.endsWith(suf)) {
        return true;
      }
    }
    return false;
  });
}

/**
 * Survey rows whose area column matches the roster area (before facility filtering).
 */
function gatherHlSurveyRowsPoolForRosterArea(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  rosterArea: FacilityRoster27Area,
  allRosterAreas?: readonly FacilityRoster27Area[],
): HlSurveyDocumentTableRow[] {
  const areaKey = columnKeys[1];
  if (areaKey === undefined) {
    return [];
  }
  if (allRosterAreas !== undefined && allRosterAreas.length > 0) {
    const byArea = assignRowsToSingleArea(dataRows, allRosterAreas, areaKey);
    return byArea.get(rosterArea.areaNameJa) ?? [];
  }
  const pool: HlSurveyDocumentTableRow[] = [];
  for (const row of dataRows) {
    const cell = String(row[areaKey] ?? "");
    if (rowMatchesArea(rosterArea, cell)) {
      pool.push(row);
    }
  }
  return pool;
}

/**
 * Keep rows whose facility column matches one roster facility (same normalization as multi-facility filter).
 */
export function filterHlSurveyRowsToSingleRosterFacility(
  rows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  facility: FacilityRoster27Facility,
): HlSurveyDocumentTableRow[] {
  const facilityKey = columnKeys[2];
  const suf = normalizeFacilityMatchKey(facility.facilityName);
  if (facilityKey === undefined || suf === "") {
    return [];
  }
  return rows.filter((row) => {
    const cell = normalizeFacilityMatchKey(String(row[facilityKey] ?? ""));
    if (cell === "") {
      return false;
    }
    return cell === suf || cell.endsWith(suf);
  });
}

/**
 * HL / staff survey rows for one roster facility (area match + facility column match).
 */
export function listHlSurveyRowsForRosterFacility(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  rosterArea: FacilityRoster27Area,
  facility: FacilityRoster27Facility,
  allRosterAreas?: readonly FacilityRoster27Area[],
): HlSurveyDocumentTableRow[] {
  const pool = gatherHlSurveyRowsPoolForRosterArea(dataRows, columnKeys, rosterArea, allRosterAreas);
  return filterHlSurveyRowsToSingleRosterFacility(pool, columnKeys, facility);
}

/**
 * HL survey rows for a roster area: area column match, optional exclusive bucket when
 * `allRosterAreas` is passed (same first-match rule as the area performance table), then
 * facility column restricted to facilities listed on that roster area.
 */
export function listHlSurveyRowsForRosterArea(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  rosterArea: FacilityRoster27Area,
  allRosterAreas?: readonly FacilityRoster27Area[],
): HlSurveyDocumentTableRow[] {
  const pool = gatherHlSurveyRowsPoolForRosterArea(dataRows, columnKeys, rosterArea, allRosterAreas);
  return filterHlSurveyRowsToRosterFacilities(pool, columnKeys, rosterArea);
}

/** Narrow a loaded survey table to rows belonging to one roster area (and its facilities). */
export function sliceHlSurveyLoadedTableByRosterArea(
  table: HlSurveyLoadedTable,
  rosterArea: FacilityRoster27Area,
  allRosterAreas: readonly FacilityRoster27Area[],
): HlSurveyLoadedTable {
  const rows = listHlSurveyRowsForRosterArea(table.rows, table.columnKeys, rosterArea, allRosterAreas);
  return {
    ...table,
    rows,
    returnedRowCount: rows.length,
    totalDataRows: rows.length,
    truncated: false,
  };
}

/** Narrow a loaded survey table to rows for one roster facility (area pool + facility column). */
export function sliceHlSurveyLoadedTableByRosterFacility(
  table: HlSurveyLoadedTable,
  rosterArea: FacilityRoster27Area,
  rosterFacility: FacilityRoster27Facility,
  allRosterAreas: readonly FacilityRoster27Area[],
): HlSurveyLoadedTable {
  const rows = listHlSurveyRowsForRosterFacility(
    table.rows,
    table.columnKeys,
    rosterArea,
    rosterFacility,
    allRosterAreas,
  );
  return {
    ...table,
    rows,
    returnedRowCount: rows.length,
    totalDataRows: rows.length,
    truncated: false,
  };
}

function assignRowsToSingleArea(
  rows: readonly HlSurveyDocumentTableRow[],
  areas: readonly FacilityRoster27Area[],
  areaKey: string,
): Map<string, HlSurveyDocumentTableRow[]> {
  const byArea = new Map<string, HlSurveyDocumentTableRow[]>();
  for (const a of areas) {
    byArea.set(a.areaNameJa, []);
  }
  for (const row of rows) {
    const cell = String(row[areaKey] ?? "");
    for (const a of areas) {
      if (rowMatchesArea(a, cell)) {
        byArea.get(a.areaNameJa)?.push(row);
        break;
      }
    }
  }
  return byArea;
}

function topQ10IssueJa(rows: readonly HlSurveyDocumentTableRow[], k10: string | null): string {
  if (k10 === null) {
    return "—";
  }
  const counts = new Map<string, number>();
  for (const row of rows) {
    const raw = String(row[k10] ?? "").trim();
    if (raw === "") {
      continue;
    }
    const parts = raw.split(/\s*;\s*|\s*；\s*/u);
    for (const p of parts) {
      const t = p.trim();
      if (t === "") {
        continue;
      }
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  let bestKey = "";
  let bestN = 0;
  for (const [k, n] of counts) {
    if (n > bestN) {
      bestN = n;
      bestKey = k;
    }
  }
  if (bestKey === "") {
    return "—";
  }
  const ja = formatHlSurveyQ10Cell(bestKey);
  return ja !== "" ? ja : bestKey;
}

/**
 * One row per roster area: HL survey metrics for rows whose Area cell matches
 * `areaNameJa` or a slash-separated segment from `sectionTitle` (roster source).
 * Areas with no valid motivation responses (`headcount` 0) are omitted.
 */
export function buildHlAreaPerformanceTableRows(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  areas: readonly FacilityRoster27Area[],
): HlAreaPerformanceTableRow[] {
  const areaKey = columnKeys[1];
  if (areaKey === undefined || areas.length === 0) {
    return [];
  }
  const k10 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 10);
  const byArea = assignRowsToSingleArea(dataRows, areas, areaKey);
  return areas
    .map((rosterArea) => {
      const rawSubset = byArea.get(rosterArea.areaNameJa) ?? [];
      const subset = filterHlSurveyRowsToRosterFacilities(rawSubset, columnKeys, rosterArea);
      const m = computeHlManagerOverviewMetrics(subset, columnKeys, columnTitles);
      const dataRowCount = subset.length;
      const participationPct =
        dataRowCount > 0 ? (m.validMotivationResponseCount / dataRowCount) * 100 : null;
      const warnSharePct =
        m.validMotivationResponseCount > 0
          ? (m.warningMotivationLe2Count / m.validMotivationResponseCount) * 100
          : null;
      const topIssueJa = topQ10IssueJa(subset, k10);
      return {
        key: rosterArea.areaNameJa,
        areaNameJa: rosterArea.areaNameJa,
        rosterArea,
        headcount: m.validMotivationResponseCount,
        dataRowCount,
        motivationAvg: m.companyMotivationAvg,
        growthFeelingAvg: m.growthFeelingAvg,
        idealGap: m.idealRealityGap,
        alertCount: m.warningMotivationLe2Count,
        warnSharePct,
        participationPct,
        topIssueJa,
      };
    })
    .filter((row) => row.headcount > 0);
}

function parseHlManagerLikertCell(raw: string): number | null {
  const v = Number.parseFloat(raw.trim());
  if (Number.isNaN(v)) {
    return null;
  }
  return v;
}

/**
 * One CSV row per HL respondent in the roster area. Y-axis label is 「氏名（拠点）」.
 * Only rows with a numeric Q11 are included so the heatmap matches survey data (no roster-only gray rows).
 */
export function buildHlPerRespondentPerformanceRowsInRosterArea(
  dataRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  rosterArea: FacilityRoster27Area,
  allRosterAreas: readonly FacilityRoster27Area[],
): HlAreaPerformanceTableRow[] {
  const pool = listHlSurveyRowsForRosterArea(dataRows, columnKeys, rosterArea, allRosterAreas);
  const facilityKey = columnKeys[2];
  const nameKey = columnKeys[3];
  if (facilityKey === undefined || nameKey === undefined) {
    return [];
  }
  const k1 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 1);
  const k2 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 2);
  const k9 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 9);
  const k11 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 11);
  const k10 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 10);
  if (k11 === null) {
    return [];
  }
  const out: HlAreaPerformanceTableRow[] = [];
  let seq = 0;
  for (const row of pool) {
    const q11 = parseHlManagerLikertCell(String(row[k11] ?? ""));
    if (q11 === null) {
      continue;
    }
    const name = String(row[nameKey] ?? "").trim();
    const fac = String(row[facilityKey] ?? "").trim();
    const q9 = k9 !== null ? parseHlManagerLikertCell(String(row[k9] ?? "")) : null;
    let idealGap: number | null = null;
    if (k1 !== null && k2 !== null) {
      const v1 = parseHlManagerLikertCell(String(row[k1] ?? ""));
      const v2 = parseHlManagerLikertCell(String(row[k2] ?? ""));
      if (v1 !== null && v2 !== null) {
        idealGap = v1 - v2;
      }
    }
    const alertCount = q11 <= 2 ? 1 : 0;
    const warnSharePct = alertCount * 100;
    seq += 1;
    const displayJa =
      name !== "" ? `${name}（${fac !== "" ? fac : "—"}）` : fac !== "" ? fac : `回答 ${String(seq)}`;
    out.push({
      key: `hl-respondent-${rosterArea.areaNameJa}-${String(seq)}`,
      areaNameJa: displayJa,
      rosterArea,
      headcount: 1,
      dataRowCount: 1,
      motivationAvg: q11,
      growthFeelingAvg: q9,
      idealGap,
      alertCount,
      warnSharePct,
      participationPct: 100,
      topIssueJa: topQ10IssueJa([row], k10),
    });
  }
  return out;
}

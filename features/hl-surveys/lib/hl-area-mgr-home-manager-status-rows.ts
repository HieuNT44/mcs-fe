import type { HlSurveyDocumentTableRow } from "../types";
import { findHlManagerQuestionColumnKey } from "./hl-manager-overview-metrics";
import { formatHlSurveyQ10Cell } from "./hl-survey-q10-display-ja";

function parseLikertCell(raw: string): number | null {
  const v = Number.parseFloat(String(raw).trim());
  if (Number.isNaN(v)) {
    return null;
  }
  return v;
}

function q10IssueTagsJa(rawQ10: string): string[] {
  const formatted = formatHlSurveyQ10Cell(rawQ10);
  if (formatted.trim() === "") {
    return [];
  }
  return formatted
    .split("；")
    .map((t) => t.trim())
    .filter((t) => t !== "");
}

/**
 * Leading service-type token (e.g. GH) before the rest of the facility name, when present.
 */
export function parseHlFacilityTypeBadge(facility: string): { badge: string; facilityLine: string } {
  const t = facility.trim();
  const m = /^([A-Z]{2,4})(?=.)/u.exec(t);
  if (m?.[1] !== undefined) {
    return { badge: m[1], facilityLine: t };
  }
  return { badge: "", facilityLine: t };
}

export type HlAreaMgrHomeManagerStatusRow = {
  key: string;
  facilityBadge: string;
  facilityLine: string;
  managerName: string;
  motivationQ11: number | null;
  /** Per-respondent Q1 − Q2 when both numeric. */
  idealGapPt: number | null;
  growthQ9: number | null;
  issueTagsJa: string[];
};

/**
 * One table row per HL survey line in the area subset (facility / name / Q9–Q11 / Q10 tags).
 */
export function buildHlAreaMgrHomeManagerStatusRows(
  areaSubsetRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): HlAreaMgrHomeManagerStatusRow[] {
  if (columnKeys.length < 4) {
    return [];
  }
  const k1 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 1);
  const k2 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 2);
  const k9 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 9);
  const k10 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 10);
  const k11 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 11);
  const facilityKey = columnKeys[2];
  const nameKey = columnKeys[3];
  if (facilityKey === undefined || nameKey === undefined || k11 === null) {
    return [];
  }

  const out: HlAreaMgrHomeManagerStatusRow[] = [];
  let seq = 0;
  for (const row of areaSubsetRows) {
    const facility = String(row[facilityKey] ?? "").trim();
    const managerName = String(row[nameKey] ?? "").trim();
    const { badge, facilityLine } = parseHlFacilityTypeBadge(facility);
    const q11 = parseLikertCell(String(row[k11] ?? ""));
    const q9 = k9 !== null ? parseLikertCell(String(row[k9] ?? "")) : null;
    let idealGapPt: number | null = null;
    if (k1 !== null && k2 !== null) {
      const q1 = parseLikertCell(String(row[k1] ?? ""));
      const q2 = parseLikertCell(String(row[k2] ?? ""));
      if (q1 !== null && q2 !== null) {
        idealGapPt = Math.round((q1 - q2) * 100) / 100;
      }
    }
    const q10raw = k10 !== null ? String(row[k10] ?? "") : "";
    const issueTagsJa = q10IssueTagsJa(q10raw);
    seq += 1;
    const keyBase = facility !== "" ? facility : `row-${String(seq)}`;
    out.push({
      key: `hm-status-${String(seq)}-${keyBase}-${managerName}`,
      facilityBadge: badge,
      facilityLine,
      managerName,
      motivationQ11: q11,
      idealGapPt,
      growthQ9: q9,
      issueTagsJa,
    });
  }
  out.sort((a, b) => {
    const fc = a.facilityLine.localeCompare(b.facilityLine, "ja");
    if (fc !== 0) {
      return fc;
    }
    return a.managerName.localeCompare(b.managerName, "ja");
  });
  return out;
}

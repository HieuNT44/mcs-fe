import type { HlSurveyDocumentTableRow } from "../types";
import { findHlManagerQuestionColumnKey } from "./hl-manager-overview-metrics";
import { formatHlSurveyQ10Cell } from "./hl-survey-q10-display-ja";

function parseMotivationCell(raw: string): number | null {
  const v = Number.parseFloat(raw.trim());
  if (Number.isNaN(v)) {
    return null;
  }
  return v;
}

function stressTagsFromQ10Cell(rawQ10: string): string[] {
  const formatted = formatHlSurveyQ10Cell(rawQ10);
  if (formatted.trim() === "") {
    return [];
  }
  return formatted.split("；").map((t) => t.trim()).filter((t) => t !== "");
}

export type HlLowMotivationAlertRow = {
  key: string;
  area: string;
  facility: string;
  fullName: string;
  motivation: number;
  stressTags: string[];
};

/**
 * Rows where Q11 (motivation) is numeric and ≤ 2, for HL manager survey tables
 * (Area / Facility / Name in columns 2–4; Q10 optional for stress tags).
 */
export function listHlLowMotivationAlertRows(
  dataRows: HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): HlLowMotivationAlertRow[] {
  if (columnKeys.length < 4) {
    return [];
  }
  const k11 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 11);
  const k10 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 10);
  const areaKey = columnKeys[1];
  const facilityKey = columnKeys[2];
  const nameKey = columnKeys[3];
  if (k11 === null || areaKey === undefined || facilityKey === undefined || nameKey === undefined) {
    return [];
  }

  const out: HlLowMotivationAlertRow[] = [];
  let seq = 0;
  for (const row of dataRows) {
    const m = parseMotivationCell(String(row[k11] ?? ""));
    if (m === null || m > 2) {
      continue;
    }
    const area = String(row[areaKey] ?? "").trim();
    const facility = String(row[facilityKey] ?? "").trim();
    const fullName = String(row[nameKey] ?? "").trim();
    const q10raw = k10 !== null ? String(row[k10] ?? "") : "";
    const stressTags = stressTagsFromQ10Cell(q10raw);
    seq += 1;
    out.push({
      key: `low-motivation-${String(seq)}-${facility}-${fullName}`,
      area,
      facility,
      fullName,
      motivation: m,
      stressTags,
    });
  }
  return out;
}

import type { HlSurveyDocumentTableRow, SurveyDocumentStream } from "../types";

function meanOf(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Mean of numeric answers per question column.
 * - hl_manager: cols 0–3 identity; Q1–Q9 & Q11 numeric; Q10/Q12 skipped.
 * - facility_staff: cols 0–2 identity; cols 3..n-2 numeric; last col free text skipped.
 */
export function computeHlSurveyQuestionAverages(
  dataRows: HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  stream: SurveyDocumentStream,
): (number | null)[] {
  const out = columnKeys.map((): number | null => null);
  const n = columnKeys.length;

  if (stream === "facility_staff") {
    for (let i = 3; i <= n - 2; i += 1) {
      const key = columnKeys[i];
      if (key === undefined) {
        continue;
      }
      const values: number[] = [];
      for (const row of dataRows) {
        const raw = String(row[key] ?? "").trim();
        const v = Number.parseFloat(raw);
        if (!Number.isNaN(v)) {
          values.push(v);
        }
      }
      out[i] = meanOf(values);
    }
    return out;
  }

  for (let i = 0; i < columnKeys.length; i += 1) {
    if (i < 4) {
      continue;
    }
    const title = (columnTitles[i] ?? "").trim().toLowerCase();
    if (title === "q10" || title === "q12") {
      continue;
    }
    const key = columnKeys[i];
    if (key === undefined) {
      continue;
    }
    const values: number[] = [];
    for (const row of dataRows) {
      const raw = String(row[key] ?? "").trim();
      const v = Number.parseFloat(raw);
      if (!Number.isNaN(v)) {
        values.push(v);
      }
    }
    out[i] = meanOf(values);
  }
  return out;
}

export function formatHlSurveyAverageCell(value: number | null): string {
  if (value === null) {
    return "—";
  }
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

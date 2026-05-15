import type { HlSurveyDocumentTableRow } from "../types";

export type HlManagerOverviewMetrics = {
  /** Mean of Q11 (current motivation), 1–5 scale. */
  companyMotivationAvg: number | null;
  /** Mean of Q9 (personal growth feeling). */
  growthFeelingAvg: number | null;
  /** mean(Q1) − mean(Q2): ideal vision vs penetration into the facility. */
  idealRealityGap: number | null;
  /** Count of responses with numeric Q11 ≤ 2. */
  warningMotivationLe2Count: number;
  /** Count of rows with a valid numeric Q11 (denominator context). */
  validMotivationResponseCount: number;
  /** Count of rows with a valid numeric Q9. */
  validQ9ResponseCount: number;
  /** Rows where both Q1 and Q2 are numeric (basis for ideal–reality gap means). */
  pairedQ1Q2NumericRowCount: number;
  /** Mean of Q1 (numeric cells only); null if no numeric Q1. */
  idealRealityMeanQ1: number | null;
  /** Mean of Q2 (numeric cells only); null if no numeric Q2. */
  idealRealityMeanQ2: number | null;
};

function meanOf(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function parseLikertCell(raw: string): number | null {
  const v = Number.parseFloat(raw.trim());
  if (Number.isNaN(v)) {
    return null;
  }
  return v;
}

export function findHlManagerQuestionColumnKey(
  columnKeys: string[],
  columnTitles: string[],
  questionNumber: number,
): string | null {
  for (let i = 0; i < columnKeys.length; i += 1) {
    const csv = (columnTitles[i] ?? columnKeys[i] ?? "").trim();
    const lower = csv.toLowerCase();
    const m = /^q(\d{1,2})$/i.exec(lower);
    if (m?.[1] !== undefined && Number.parseInt(m[1], 10) === questionNumber) {
      return columnKeys[i] ?? null;
    }
    const mj = /^設問(\d{1,2})$/.exec(csv);
    if (mj?.[1] !== undefined && Number.parseInt(mj[1], 10) === questionNumber) {
      return columnKeys[i] ?? null;
    }
  }
  return null;
}

function collectNumericColumn(
  rows: HlSurveyDocumentTableRow[],
  columnKey: string | null,
): number[] {
  if (columnKey === null) {
    return [];
  }
  const values: number[] = [];
  for (const row of rows) {
    const parsed = parseLikertCell(String(row[columnKey] ?? ""));
    if (parsed !== null) {
      values.push(parsed);
    }
  }
  return values;
}

/**
 * KPIs for HL (ホーム長) national survey: motivation average, Q9, ideal–reality gap, low-motivation count.
 */
export function computeHlManagerOverviewMetrics(
  dataRows: HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): HlManagerOverviewMetrics {
  const k1 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 1);
  const k2 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 2);
  const k9 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 9);
  const k11 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 11);

  const q1Vals = collectNumericColumn(dataRows, k1);
  const q2Vals = collectNumericColumn(dataRows, k2);
  const q9Vals = collectNumericColumn(dataRows, k9);
  const q11Vals = collectNumericColumn(dataRows, k11);

  let pairedQ1Q2NumericRowCount = 0;
  if (k1 !== null && k2 !== null) {
    for (const row of dataRows) {
      if (parseLikertCell(String(row[k1] ?? "")) !== null && parseLikertCell(String(row[k2] ?? "")) !== null) {
        pairedQ1Q2NumericRowCount += 1;
      }
    }
  }

  const m1 = meanOf(q1Vals);
  const m2 = meanOf(q2Vals);
  let idealRealityGap: number | null = null;
  if (m1 !== null && m2 !== null) {
    idealRealityGap = m1 - m2;
  }

  let warningMotivationLe2Count = 0;
  for (const v of q11Vals) {
    if (v <= 2) {
      warningMotivationLe2Count += 1;
    }
  }

  return {
    companyMotivationAvg: meanOf(q11Vals),
    growthFeelingAvg: meanOf(q9Vals),
    idealRealityGap,
    warningMotivationLe2Count,
    validMotivationResponseCount: q11Vals.length,
    validQ9ResponseCount: q9Vals.length,
    pairedQ1Q2NumericRowCount,
    idealRealityMeanQ1: m1,
    idealRealityMeanQ2: m2,
  };
}

/** Mean score per HL survey question (1-based question numbers). */
export function computeHlManagerQuestionMeans(
  dataRows: HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  questionNumbers: readonly number[],
): Record<number, number | null> {
  const out: Record<number, number | null> = {};
  for (const q of questionNumbers) {
    const key = findHlManagerQuestionColumnKey(columnKeys, columnTitles, q);
    out[q] = meanOf(collectNumericColumn(dataRows, key));
  }
  return out;
}

import type { HlSurveyDocumentTableRow } from "../types";

import { computeHlManagerQuestionMeans } from "./hl-manager-overview-metrics";

/** HL manager survey Q1–Q9 short labels for charts (1-based index). */
export const HL_AREA_MGR_COMPARE_QUESTION_SHORT_JA: Record<number, string> = {
  1: "Q1.理想",
  2: "Q2.浸透度",
  3: "Q3.信頼",
  4: "Q4.指導",
  5: "Q5.馴染み",
  6: "Q6.働きがい",
  7: "Q7.MGR(チーム)",
  8: "Q8.MGR(数値)",
  9: "Q9.成長",
};

const Q_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type HlAreaMgrQuestionCompareDatum = {
  question: string;
  series: string;
  /** Bar height (0 when no numeric responses). */
  mean: number;
  /** Tooltip / legend text. */
  meanLabel: string;
  /** Distinguishes series for chart styling. */
  kind: "area" | "company";
};

/**
 * Long-format rows for a grouped column chart: per-question means for an area subset vs all rows.
 */
export function buildHlAreaMgrQuestionCompareChartData(
  allRows: readonly HlSurveyDocumentTableRow[],
  areaRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  areaSeriesLabelJa: string,
  companySeriesLabelJa: string,
): HlAreaMgrQuestionCompareDatum[] {
  const companyMeans = computeHlManagerQuestionMeans([...allRows], columnKeys, columnTitles, Q_NUMBERS);
  const areaMeans = computeHlManagerQuestionMeans([...areaRows], columnKeys, columnTitles, Q_NUMBERS);
  const data: HlAreaMgrQuestionCompareDatum[] = [];
  for (const q of Q_NUMBERS) {
    const question = HL_AREA_MGR_COMPARE_QUESTION_SHORT_JA[q] ?? `Q${String(q)}`;
    const aMean = areaMeans[q] ?? null;
    const cMean = companyMeans[q] ?? null;
    data.push({
      question,
      series: areaSeriesLabelJa,
      mean: aMean === null ? 0 : Math.round(aMean * 100) / 100,
      meanLabel: aMean === null ? "—" : (Math.round(aMean * 100) / 100).toFixed(2),
      kind: "area",
    });
    data.push({
      question,
      series: companySeriesLabelJa,
      mean: cMean === null ? 0 : Math.round(cMean * 100) / 100,
      meanLabel: cMean === null ? "—" : (Math.round(cMean * 100) / 100).toFixed(2),
      kind: "company",
    });
  }
  return data;
}

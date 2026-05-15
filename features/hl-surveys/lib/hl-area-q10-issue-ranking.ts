import { findHlManagerQuestionColumnKey } from "./hl-manager-overview-metrics";
import { formatHlSurveyQ10Cell } from "./hl-survey-q10-display-ja";
import type { HlSurveyDocumentTableRow } from "../types";

export type HlAreaQ10IssueRankItem = {
  rank: number;
  issueJa: string;
  count: number;
};

function collectHlQ10TagCounts(
  areaRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): Map<string, number> | null {
  const k10 = findHlManagerQuestionColumnKey(columnKeys, columnTitles, 10);
  if (k10 === null) {
    return null;
  }
  const counts = new Map<string, number>();
  for (const row of areaRows) {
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
  return counts;
}

/**
 * Total Q10 tag selections across all rows (sum of per-tag counts; one row can contribute multiple tags).
 */
export function sumHlQ10TagSelections(
  rows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
): number {
  const counts = collectHlQ10TagCounts(rows, columnKeys, columnTitles);
  if (counts === null) {
    return 0;
  }
  let total = 0;
  for (const c of counts.values()) {
    total += c;
  }
  return total;
}

/**
 * Rank free-text Q10 issue tags for an area (same split rules as the area performance table).
 */
export function buildHlAreaQ10IssueRanking(
  areaRows: readonly HlSurveyDocumentTableRow[],
  columnKeys: string[],
  columnTitles: string[],
  limit: number,
): HlAreaQ10IssueRankItem[] {
  if (limit <= 0) {
    return [];
  }
  const counts = collectHlQ10TagCounts(areaRows, columnKeys, columnTitles);
  if (counts === null) {
    return [];
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, limit);
  return top.map(([rawKey, count], i) => {
    const ja = formatHlSurveyQ10Cell(rawKey);
    return {
      rank: i + 1,
      issueJa: ja !== "" ? ja : rawKey,
      count,
    };
  });
}

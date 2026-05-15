import type { SurveyDocumentStream } from "../types";

import { hlSurveyDetailHeaderJa } from "./hl-survey-detail-header-ja";

/**
 * Column title shown in the detail table header.
 * Staff CSV uses long Japanese headers; we show short labels aligned with HL-style 設問N.
 */
export function surveyDetailTableColumnTitleJa(
  stream: SurveyDocumentStream,
  idx: number,
  columnCount: number,
  csvHeader: string,
): string {
  if (stream !== "facility_staff") {
    return hlSurveyDetailHeaderJa(csvHeader);
  }
  if (idx === 0) {
    return "回答日時";
  }
  if (idx === 1) {
    return "エリア";
  }
  if (idx === 2) {
    return "事業所";
  }
  if (idx === columnCount - 1) {
    return "自由記載";
  }
  const q = idx - 2;
  if (q >= 1) {
    return `設問${String(q)}`;
  }
  return hlSurveyDetailHeaderJa(csvHeader);
}

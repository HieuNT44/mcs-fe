/**
 * Map Q10 (stress multi-select) English option labels to Japanese for display.
 * Unknown segments (e.g. free Japanese after ";") are left unchanged.
 */
const SEGMENT_EN_TO_JA: ReadonlyArray<readonly [string, string]> = [
  ["some burden, nothing major", "軽い負担感（重大なストレスはない）"],
  ["problem staff handling", "問題職員への対応"],
  ["successor issue", "後継者課題"],
  ["staff dev / care quality", "スタッフ育成・ケア品質への課題"],
  ["turnover / shift gaps", "離職・シフト穴"],
  ["resident sales", "入居営業"],
  ["local/government liaison", "地域・行政対応"],
  ["family handling", "利用者家族対応"],
  ["office work (pc)", "事務作業（PC等）"],
  ["resident handling", "利用者対応"],
  ["staff relationships", "職員間人間関係"],
];

function translateQ10Segment(segment: string): string {
  const t = segment.trim();
  if (t === "") {
    return "";
  }
  const lower = t.toLowerCase();
  for (const [en, ja] of SEGMENT_EN_TO_JA) {
    if (lower === en.toLowerCase()) {
      return ja;
    }
  }
  return t;
}

export function formatHlSurveyQ10Cell(raw: string): string {
  const s = raw.trim();
  if (s === "") {
    return "";
  }
  const parts = s.split(/\s*;\s*|\s*；\s*/u);
  const mapped = parts.map((p) => translateQ10Segment(p)).filter((p) => p !== "");
  return mapped.join("；");
}

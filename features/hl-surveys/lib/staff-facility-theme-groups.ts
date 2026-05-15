import {
  DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1,
  type LikertBandThresholds,
} from "./survey-indicator-thresholds-schema";

/**
 * Staff facility wellbeing survey: theme groups and 1-based 設問 indices (CSV columns c3..c{n-2}).
 * Aligned with the summary matrix used for reporting.
 */
export const STAFF_FACILITY_THEME_DEFS = [
  {
    key: "peers",
    labelJa: "同僚との関係",
    questionIds: [2, 6, 7, 8, 9, 10, 11, 20],
  },
  {
    key: "supervisor",
    labelJa: "上司との関係",
    questionIds: [12, 13, 14, 19],
  },
  {
    key: "culture",
    labelJa: "組織文化と受容性",
    questionIds: [1, 5, 17, 18],
  },
  {
    key: "growth",
    labelJa: "成長と専門性",
    questionIds: [4, 15, 16],
  },
  {
    key: "motivation",
    labelJa: "モチベーションと目標",
    questionIds: [21],
  },
  {
    key: "mental_health",
    labelJa: "精神的な健康",
    questionIds: [3],
  },
] as const;

/**
 * Full question prompt text from staff-facility CSV header row (設問1〜21).
 * Index 0 = 設問1, aligned with column index questionNumber + 2 in parsed rows.
 *
 * Vietnamese prompts (same order) for UI copy in settings / help text.
 */
export const STAFF_FACILITY_QUESTION_PROMPT_VI: readonly string[] = [
  "Cảm thấy môi trường làm việc quan tâm giúp người mới làm quen với công việc, người cư trú và đồng nghiệp",
  "Những điều chưa rõ hoặc lo lắng về công việc có thể trao đổi thoải mái với đồng nghiệp",
  "Không cảm thấy căng thẳng quá mức",
  "Cảm thấy tại cơ sở có nhiều trao đổi thông tin về chăm sóc",
  "Cảm thấy không khí tại cơ sở vui vẻ, tích cực",
  "Cảm nhận từ đồng nghiệp mong muốn \"chăm sóc tốt hơn\"",
  "Đồng nghiệp không thực hiện hành vi chăm sóc khiến tôi khó chịu hoặc nghi ngờ",
  "Thường xuyên được đồng nghiệp giúp đỡ",
  "Có thể chào hỏi thoải mái với đồng nghiệp",
  "Giữa nhân viên có thể trao đổi lời nói và phân công vai trò một cách dễ chịu",
  "Có thể tự do truyền đạt đề xuất (ý kiến) tới đồng nghiệp",
  "HL / Người phụ trách cơ sở thường xuyên theo dõi công việc của chúng tôi",
  "Có thể trao đổi thoải mái với HL / Người phụ trách cơ sở về chăm sóc",
  "Cảm nhận từ HL / Người phụ trách cơ sở là \"được tin tưởng · được kỳ vọng\"",
  "Qua công việc hằng ngày cảm nhận được sự trưởng thành",
  "Đồng nghiệp biết điều mình giỏi và điều mình chưa giỏi trong công việc",
  "Cảm thấy dễ báo cáo thất bại hoặc sai sót trong môi trường làm việc",
  "Cảm thấy môi trường nơi được chỉ ra thẳng thắn điều tốt và điều chưa tốt",
  "Có thể đồng cảm với phương châm chăm sóc của HL / Người phụ trách cơ sở",
  "Đồng cảm với tư duy và cách làm chăm sóc của đồng nghiệp",
  "Tại nơi làm việc này có điều muốn làm (muốn hiện thực hóa)",
];

export const STAFF_FACILITY_QUESTION_HEADER_JA: readonly string[] = [
  "1．新人が、業務・入居者・スタッフに馴染めるよう配慮がある職場だと感じる",
  "2．仕事に関してわからないことや不安に感じることは、同僚と気軽に相談することができる",
  "3．過度なストレスを感じていない",
  "4．ケアに関して情報交換が多い職場であると感じる",
  "5．事業所の雰囲気は明るい",
  "6．同僚から「より良いケアをしたい」という意欲を感じる",
  "7．同僚は、あなたが不快・疑問に思うようなケアをしていない",
  "8．同僚には、よく助けてもらえる",
  "9．同僚と気持ち良く挨拶を交わすことができている",
  "10．職員間で気持ち良く声掛けや役割分担ができている",
  "11．同僚には自由に提案（意見）を伝えることができる",
  "12．HL/施設長は、自分たちの業務をよく見てくれている",
  "13．HL/施設長とは、ケアに関して気軽に話すことができる",
  "14．HL/施設長から「信頼されている・期待されている」と感じる",
  "15．日常業務を通して、成長を実感できている",
  "16．仕事で「得意なこと・苦手なこと」を同僚に知ってもらえている",
  "17．失敗やミスを報告しやすい職場であると感じる",
  "18．良いものは良い、悪いものは悪いと、伝えてもらえる職場である",
  "19．HL/施設長のケア方針に共感することができる",
  "20．同僚のケアの考え方ややり方に共感できる",
  "21．この職場でやりたいこと（実現したいこと）がある",
];

export function getStaffFacilityQuestionHeaderJa(questionNumber: number): string | undefined {
  const i = questionNumber - 1;
  if (i < 0 || i >= STAFF_FACILITY_QUESTION_HEADER_JA.length) {
    return undefined;
  }
  return STAFF_FACILITY_QUESTION_HEADER_JA[i];
}

/** Prompt text only, without the leading "N．" / "N." prefix from the CSV header. */
export function getStaffFacilityQuestionPromptJa(questionNumber: number): string | undefined {
  const raw = getStaffFacilityQuestionHeaderJa(questionNumber);
  if (raw === undefined) {
    return undefined;
  }
  return raw.replace(/^\d+[．.]\s*/, "");
}

export function getStaffFacilityQuestionPromptVi(questionNumber: number): string | undefined {
  const i = questionNumber - 1;
  if (i < 0 || i >= STAFF_FACILITY_QUESTION_PROMPT_VI.length) {
    return undefined;
  }
  return STAFF_FACILITY_QUESTION_PROMPT_VI[i];
}

export type StaffFacilityThemeBand = "empty" | "bad" | "normal" | "good";

export type StaffFacilityThemeSummary = {
  key: string;
  labelJa: string;
  questionIds: readonly number[];
  average: number | null;
  band: StaffFacilityThemeBand;
};

/** 設問 k (1-based) maps to column index k + 2 (after timestamp / area / facility). */
function columnIndexForQuestion(questionNumber: number): number {
  return questionNumber + 2;
}

function themeAverageFromColumnAverages(
  averages: readonly (number | null)[],
  columnCount: number,
  questionIds: readonly number[],
): number | null {
  const values: number[] = [];
  for (const q of questionIds) {
    const colIdx = columnIndexForQuestion(q);
    if (colIdx < 3 || colIdx > columnCount - 2) {
      continue;
    }
    const v = averages[colIdx];
    if (v !== null && v !== undefined && !Number.isNaN(v)) {
      values.push(v);
    }
  }
  if (values.length === 0) {
    return null;
  }
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Classify mean score: red / blue / green bands (non-overlapping).
 * bad: mean strictly below badBelow; normal: mean below goodFrom; good: mean at or above goodFrom.
 */
export function classifyStaffFacilityThemeBand(
  average: number | null,
  likert: LikertBandThresholds = DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1.staffThemeLikert,
): StaffFacilityThemeBand {
  if (average === null || Number.isNaN(average)) {
    return "empty";
  }
  if (average < likert.badBelow) {
    return "bad";
  }
  if (average < likert.goodFrom) {
    return "normal";
  }
  return "good";
}

export function computeStaffFacilityThemeSummaries(
  perColumnAverages: readonly (number | null)[],
  columnCount: number,
  likert: LikertBandThresholds = DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1.staffThemeLikert,
): StaffFacilityThemeSummary[] {
  return STAFF_FACILITY_THEME_DEFS.map((def) => {
    const average = themeAverageFromColumnAverages(perColumnAverages, columnCount, def.questionIds);
    return {
      key: def.key,
      labelJa: def.labelJa,
      questionIds: def.questionIds,
      average,
      band: classifyStaffFacilityThemeBand(average, likert),
    };
  });
}

/**
 * Themes with the lowest mean scores first (interpreted as weaker workplace sentiment).
 */
export function pickWorstStaffFacilityThemeSummaries(
  summaries: readonly StaffFacilityThemeSummary[],
  limit: number,
): StaffFacilityThemeSummary[] {
  if (limit <= 0) {
    return [];
  }
  const scored = summaries.filter((s): s is StaffFacilityThemeSummary & { average: number } => {
    return s.average !== null && !Number.isNaN(s.average);
  });
  const sorted = [...scored].sort((a, b) => a.average - b.average);
  return sorted.slice(0, limit);
}

/**
 * Lowest-mean themes among those classified `bad` (mean strictly below `likert.badBelow`).
 * Use for "課題" / issue lists so only below-standard scores appear, not every relative low in the top-N.
 */
export function pickWorstStaffFacilityThemeSummariesInBadBand(
  summaries: readonly StaffFacilityThemeSummary[],
  limit: number,
): StaffFacilityThemeSummary[] {
  const subset = summaries.filter(
    (s) => s.band === "bad" && s.average !== null && !Number.isNaN(s.average),
  );
  return pickWorstStaffFacilityThemeSummaries(subset, limit);
}

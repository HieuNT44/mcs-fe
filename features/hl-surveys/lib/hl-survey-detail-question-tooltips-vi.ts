/**
 * Vietnamese question text for HL survey (設問1〜12), aligned with hl-survey-detail-question-tooltips-ja.
 */
const QUESTION_TOOLTIP_VI: Readonly<Record<number, string>> = {
  1: "Mức độ làm rõ hình ảnh cơ sở lý tưởng hướng tới nhận cư (cụ thể, có hình dung rõ ràng, v.v.) (thang 1–5)",
  2: "Hình ảnh cơ sở lý tưởng đã thấm nhuần vào hoạt động tại home hay chưa (thang 1–5)",
  3: "Mức độ nỗ lực để nhận được sự tin tưởng từ nhân viên (thang 1–5)",
  4: "Phản ứng, thông tin và xử lý thực tế đối với chăm sóc không phù hợp (hoặc gần không phù hợp), v.v. (thang 1–5)",
  5: "Môi trường có thuận lợi để nhân viên mới làm việc và phát triển hay không (thang 1–5)",
  6: "Mức độ nỗ lực xây dựng môi trường làm việc tốt (thang 1–5)",
  7: "Từ góc độ team building, mức độ hỗ trợ và can thiệp từ quản lý có đủ hay không (thang 1–5)",
  8: "Hướng tới các chỉ tiêu số về nhận cư, vận hành, doanh thu, v.v., mức độ hỗ trợ và can thiệp từ quản lý có đủ hay không (thang 1–5)",
  9: "Có cảm nhận được bản thân đang trưởng thành hay không (thang 1–5)",
  10: "Chọn tất cả các yếu tố hiện đang gây căng thẳng (có thể chọn nhiều)",
  11: "Mức độ động lực (motivation) hiện tại (thang 1–5)",
  12: "Ý kiến tự do (ý kiến, bối cảnh, v.v.; nội dung làm cơ sở cho câu 11 có thể được ghi ở đây)",
};

/** Purpose groups for settings UI: collapsible sections by survey intent. */
export const HL_SURVEY_QUESTION_GROUP_DEFS: readonly {
  readonly key: string;
  readonly titleVi: string;
  readonly purposeVi: string;
  readonly questionNumbers: readonly number[];
}[] = [
  {
    key: "hl-g-vision",
    titleVi: "Hình ảnh lý tưởng & lan tỏa",
    purposeVi: "Làm rõ và truyền đạt hình ảnh cơ sở mục tiêu hướng tới nhận cư.",
    questionNumbers: [1, 2],
  },
  {
    key: "hl-g-trust-quality",
    titleVi: "Niềm tin nhân viên & chất lượng / rủi ro",
    purposeVi: "Đánh giá niềm tin từ nhân viên và phản ứng trước rủi ro chăm sóc.",
    questionNumbers: [3, 4],
  },
  {
    key: "hl-g-workplace",
    titleVi: "Môi trường làm việc",
    purposeVi: "Môi trường cho người mới và nỗ lực xây dựng nơi làm việc tích cực.",
    questionNumbers: [5, 6],
  },
  {
    key: "hl-g-manager-support",
    titleVi: "Hỗ trợ từ cấp quản lý",
    purposeVi: "Mức độ hỗ trợ của quản lý về con người (team) và chỉ tiêu số.",
    questionNumbers: [7, 8],
  },
  {
    key: "hl-g-self-wellbeing",
    titleVi: "Trưởng thành, căng thẳng & động lực",
    purposeVi: "Tự đánh giá phát triển bản thân, yếu tố căng thẳng và mức độ động lực.",
    questionNumbers: [9, 10, 11],
  },
  {
    key: "hl-g-free",
    titleVi: "Góp ý mở",
    purposeVi: "Thu thập ý kiến tự do và bối cảnh bổ sung.",
    questionNumbers: [12],
  },
];

export function getHlSurveyQuestionTooltipVi(questionNumber: number): string | undefined {
  return QUESTION_TOOLTIP_VI[questionNumber];
}

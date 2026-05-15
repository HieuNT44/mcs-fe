/**
 * Full Japanese question text for HL survey detail table header tooltips (設問1〜12).
 */
const QUESTION_TOOLTIP_JA: Readonly<Record<number, string>> = {
  1: "入居に向けた理想の事業所像（具体的イメージの有無など）が明確にあるか（1〜5）",
  2: "理想の事業所像がホームに浸透しているか（1〜5）",
  3: "スタッフからの信頼を得るよう努めているか（1〜5）",
  4: "不適切ケア（不適切に近いケア、含む）等への対応・周知と実態の乖離への取り組み（1〜5）",
  5: "新人スタッフにとって働きやすい・育ちやすい環境か（1〜5）",
  6: "良好な職場づくりに努めているか（1〜5）",
  7: "チームビルディング等の観点で、マネージャーからの支援・関与は十分か（1〜5）",
  8: "入居・稼働・収益など各数値目標の達成に向け、マネージャーからの支援・関与は十分か（1〜5）",
  9: "自身の成長を感じているか（1〜5）",
  10: "現在ストレスを感じている要因として該当するものをすべて選んでください（複数選択可）",
  11: "現在の意欲（モチベーション）水準（1〜5）",
  12: "自由記述（ご意見・背景など。設問11の根拠となる内容もここに記載される場合があります）",
};

export function getHlSurveyQuestionTooltipJa(questionNumber: number): string | undefined {
  return QUESTION_TOOLTIP_JA[questionNumber];
}

/** Purpose groups for settings UI: collapsible sections by survey intent. */
export const HL_SURVEY_QUESTION_GROUP_DEFS: readonly {
  readonly key: string;
  readonly titleJa: string;
  readonly purposeJa: string;
  readonly questionNumbers: readonly number[];
}[] = [
  {
    key: "hl-g-vision",
    titleJa: "理想像の浸透",
    purposeJa: "目指す事業所像の明確化と、現場への伝達・浸透。",
    questionNumbers: [1, 2],
  },
  {
    key: "hl-g-trust-quality",
    titleJa: "スタッフの信頼とケア品質・リスク",
    purposeJa: "スタッフからの信頼と、ケア上のリスクへの対応を評価。",
    questionNumbers: [3, 4],
  },
  {
    key: "hl-g-workplace",
    titleJa: "職場環境",
    purposeJa: "新人にとっての働きやすさと、良好な職場づくりへの取り組み。",
    questionNumbers: [5, 6],
  },
  {
    key: "hl-g-manager-support",
    titleJa: "マネージャーの支援",
    purposeJa: "チーム面・数値目標面でのマネージャー支援の十分さ。",
    questionNumbers: [7, 8],
  },
  {
    key: "hl-g-self-wellbeing",
    titleJa: "成長・ストレス・意欲",
    purposeJa: "自己成長の実感、ストレス要因、意欲水準の自己評価。",
    questionNumbers: [9, 10, 11],
  },
  {
    key: "hl-g-free",
    titleJa: "自由記述",
    purposeJa: "自由意見と背景情報の収集。",
    questionNumbers: [12],
  },
];

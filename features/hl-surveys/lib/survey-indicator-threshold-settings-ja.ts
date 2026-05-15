import type { STAFF_FACILITY_THEME_DEFS } from "./staff-facility-theme-groups";

/** Column header: suggested actions differ by viewer role. */
export const BEST_PRACTICE_COLUMN_TITLE_JA = "ベストプラクティス／推奨アクション";

export const STAFF_SURVEY_BEST_PRACTICE_JA: Record<
  (typeof STAFF_FACILITY_THEME_DEFS)[number]["key"],
  { divisionJa: string; areaJa: string; homuchoJa: string }
> = {
  peers: {
    divisionJa:
      "同僚行動の基準（バディ・シャドーイング、申し送り）と非暴力コミュニケーション・心理的安全性の研修を全社展開。文化監査に指標を組み込み、閾値アラート時は30〜60日の改善計画（HQオーナー付き）を必須化。",
    areaJa:
      "アラート施設を優先訪問し、申し送り実践を観察。NV・HLに短いヒアリングで信頼のボトルネックを特定。エリア会で好事例を共有し、強いHLが一時メンターとなる。2週ごとのチェックリストで進捗を追跡。",
    homuchoJa:
      "構造化申し送り（優先・リスク・支援要請の3問）と週替わりバディを実施。孤立の兆候には早期介入。各シフト後に協働の良い行動を公に認める。",
  },
  supervisor: {
    divisionJa:
      "HL–スタッフ1on1の枠組み（頻度・内容・記録）を標準化し、傾聴・建設的フィードバックを研修。管理負荷を点検し、HL評価に「NVが話しやすい」指標を設定。上司への相談しづらさのパターンには介入。",
    areaJa:
      "HLへの現場コーチング（オープン質問、1on1後の行動コミット、作業指示のみに偏らない）。弱いHLには数シフト同行。NVが依然不安ならエリアHR・社内調停を手配。小さな貢献への感謝を公に促す。",
    homuchoJa:
      "1on1を定期化（例：15分／人／月）：傾聴10分＋小さな改善1件5分。記録し継続。キャンセル連続を避ける。NVから事前にテーマをもらい不安を減らす。",
  },
  culture: {
    divisionJa:
      "行動価値（尊重・インクルージョン）を全社オンボーディングに組み込み、短周期で行動サーベイ。多言語の社内コミュニケーションに投資。低スコア時は「言葉と行動のギャップ縮小」キャンペーンを前後測定付きで実施。",
    areaJa:
      "HLと軽いリチュアル（挨拶、huddle 5分、匿名意見箱）を設計。類似施設で学び合い。各調査後に具体行動1〜2件を選び4週間後に検証。",
    homuchoJa:
      "シフトで使う「受容・尊重」の行動3つを明示。シフト初めのhuddleで再確認。匿名意見を週内にフィードバックし、小さな変更を公にして信頼を高める。",
  },
  growth: {
    divisionJa:
      "業界標準の資格・OJTロードマップ、社内奨学金、役割別の短い学習ライブラリを整備。キャリアと処遇の透明性を高め、「成長・専門性」テーマ低下時は研修予算を優先。",
    areaJa:
      "施設ごとの研修実績を点検し、オンライン＋実践メンターで穴を埋める。NV同士のスキルペアリング。HLにNV1人あたり月1の成長目標と進捗報告を求める。",
    homuchoJa:
      "NVごとに4〜8週で伸ばすスキル1つを選び、社内メンターをつける。資格・ケア事例など具体の進捗を記録し、フィードバック付き実践機会をつくる。",
  },
  motivation: {
    divisionJa:
      "全社のワークロード（人員・シフト・兼務）を見直し、OKRに仕事の意味を明確化。非物質的承認と改善参加の機会を拡充。動機低下時はKPI圧力のみに頼らない。",
    areaJa:
      "HLとシフト配分・休暇・公平な承認について協議。週次の小さな目標と具体的称賛を試行。組織改善後も無関心なら一時的な役割調整や外部メンターを検討。",
    homuchoJa:
      "シフト配分と負荷の公平性を点検し、不要な兼務を減らす。週次の小目標と行動への具体的称賛。改善が見られなければ一時役割調整し、エリアMGRに早期報告。",
  },
  mental_health: {
    divisionJa:
      "EAP・ホットライン、バーンアウトガイドライン、残業上限を展開。管理者に早期兆候の研修。NVが疲労を申告しても不利益にしない—入居者・NVの安全を最優先。",
    areaJa:
      "赤アラート時は早期訪問、一時的負荷軽減（施設間人員調整）、不安なNVへのHL 1on1。専門家につなぎ30〜60日追跡。法的・ケア安全リスクはHQへ。",
    homuchoJa:
      "疲労兆候時は一時的に負荷を下げ、休息とシフト調整を優先。EAP・ホットラインを周知。機密の1on1を継続。ケア安全リスクはエリアMGRへ報告。",
  },
};

export const STAFF_SURVEY_SETTINGS_THEME_ROWS: Array<{ meaningBody: string }> = [
  {
    meaningBody: "同僚間のつながり・支援・協力の度合い。低いと内部対立や孤立のリスク。",
  },
  {
    meaningBody: "直属上司からの信頼・尊重・支援。低いとプレッシャーやエンゲージメント低下。",
  },
  {
    meaningBody: "会社文化への適合・受容の実感。低いと孤立や離職リスク。",
  },
  {
    meaningBody: "学習・スキル向上・キャリア機会。低いと停滞感・モチベーション低下。",
  },
  {
    meaningBody: "意欲・主体性・目標の明確さ。低いと無関心・パフォーマンス低下。",
  },
  {
    meaningBody: "ストレス・不安・疲労感。低いとバーンアウト・欠勤・離職リスク。",
  },
];

export type HlSettingsRowJa = {
  key: string;
  indicatorJa: string;
  meaningBody: string;
  formula: string;
  control: "hl-likert" | "hl-likert-shared" | "hl-gap" | "hl-warn";
  bestPracticeDivisionJa: string;
  bestPracticeAreaJa: string;
  bestPracticeHomuchoJa: string;
};

export const HL_SETTINGS_ROWS_JA: readonly HlSettingsRowJa[] = [
  {
    key: "hl-q11",
    indicatorJa: "全社意欲平均（5点満点）",
    meaningBody: "すべてのホーム長の意欲・エンゲージメントの平均水準",
    formula: "全ホーム長の設問11（意欲）の合計 ÷ 回答したホーム長数",
    control: "hl-likert",
    bestPracticeDivisionJa:
      "HL定着戦略（処遇・キャリア・承認）を明確化。閾値悪化時は全国の管理負荷・TOPコミュニケーション・HL向けウェルビーイングプログラムを見直す。",
    bestPracticeAreaJa:
      "エリア内の閾値下HLリストを作成し、定期コーチング（例：2週に1回）と具体行動目標を設定。高スコアHLをバディに。エリア会で進捗を追い、追加リソースはHQへ。",
    bestPracticeHomuchoJa:
      "調査に正直に回答し、週1つの個人行動（例：シフト後NVへの傾聴10分）を記録。行き詰まりはエリアMGRに相談。責任をNVに押し付けない。",
  },
  {
    key: "hl-q9",
    indicatorJa: "成長実感（Q9）平均",
    meaningBody: "ホーム長が業務を通じて成長を実感している度合い",
    formula: "全ホーム長の設問9の合計 ÷ 回答したホーム長数",
    control: "hl-likert-shared",
    bestPracticeDivisionJa:
      "HLの専門化・資格・ローテーションのキャリア階段を設計。成長実感を意味のある業務（品質改善・NVメンタリング）と結びつける。",
    bestPracticeAreaJa:
      "HLごとに四半期で伸ばすスキル1〜2つを決め、社内外メンターを配置。小さな改善プロジェクトで成果を見える化し、エリアMGRが迅速にフィードバック。",
    bestPracticeHomuchoJa:
      "施設内の小さな改善（安全・品質・入居者体験）を4〜8週で完遂。成長の証拠を記録しNVと共有。ベンチマーク施設訪問があれば学ぶ。",
  },
  {
    key: "hl-gap",
    indicatorJa: "全体 理想・現実ギャップ",
    meaningBody: "ビジョンと現場への浸透度の平均的な乖離（「理想と現実の差」）",
    formula: "全ホーム長の (Q1 − Q2) の平均",
    control: "hl-gap",
    bestPracticeDivisionJa:
      "ビジョンと実リソース（人員・物資・時間）を突合し、現場向けメッセージとKPIを調整。一方的な結果批判ではなく「なぜ浸透しないか」を双方向で聴く。",
    bestPracticeAreaJa:
      "HLと具体行動1〜2件（huddle、行動ボード、NVへの感謝）を選び、スローガンではなくスキルでギャップを縮小。4〜8週後にNVの認識変化を確認。",
    bestPracticeHomuchoJa:
      "週ごとに具体行動（ボード更新、シフト後の感謝、huddle 5分）を継続。NVに「ビジョンが現実に感じられること」を聞く。",
  },
  {
    key: "hl-warn",
    indicatorJa: "要警戒（意欲2以下）",
    meaningBody: "疲労・離職リスクが高いホーム長の人数・比率",
    formula: "設問11のスコアが2以下のホーム長の件数（または比率）",
    control: "hl-warn",
    bestPracticeDivisionJa:
      "HR・リスク手順を起動：HLウェルビーイングチェックリスト、残業上限、閾値超過時のEAP。30・60・90日追跡し、制度要因（処遇・圧力・報告文化）を分析。",
    bestPracticeAreaJa:
      "訪問・伴走を最優先。一時的運営負荷を下げ、代行要員を調整。HLを孤立させず、メンター・専門家につなぐ。ケア品質低下の兆候はHQへ。",
    bestPracticeHomuchoJa:
      "EAP・ホットラインを活用。残業・負荷を下げ、MGRに運営支援を依頼。疲労のサインを隠さず、入居者安全と自身の健康を最優先。",
  },
];

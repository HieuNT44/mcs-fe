import type { FacilityRoster27Facility } from "@/features/facilities";

import {
  buildMockScopeOverviewKpis,
  buildMockScopeRadarData,
  COMPANY_SERIES_LABEL_JA,
  type AreaManagerMockIssueKpi,
  type AreaManagerMockIssueRadarDatum,
} from "./area-manager-solutions-issue-chart-mock";

export type AreaManagerMockIssueSeverity = "high" | "medium" | "low";

export type { AreaManagerMockIssueKpi, AreaManagerMockIssueRadarDatum };

export type AreaManagerMockFacilityIssue = {
  id: string;
  titleJa: string;
  detailJa: string;
  severity: AreaManagerMockIssueSeverity;
  sourceLabel: string;
};

type ScopeChartFields = {
  scopeNameJa: string;
  scopeMetaJa: string;
  overviewKpis: readonly AreaManagerMockIssueKpi[];
  radarScopeLabelJa: string;
  radarBaselineLabelJa: string;
  radarTitleJa: string;
  radarData: readonly AreaManagerMockIssueRadarDatum[];
};

function buildScopeChartFields(
  scopeKey: string,
  scopeNameJa: string,
  scopeMetaJa: string,
  isAreaScope: boolean,
  areaNameJa: string,
): ScopeChartFields {
  const radarScopeLabelJa = isAreaScope ? `${areaNameJa}平均` : `${scopeNameJa}平均`;
  const radarBaselineLabelJa = isAreaScope ? COMPANY_SERIES_LABEL_JA : `${areaNameJa}平均`;
  const radarTitleJa = isAreaScope ? "全社平均とのスコア比較" : "エリア平均とのスコア比較";
  return {
    scopeNameJa,
    scopeMetaJa,
    overviewKpis: buildMockScopeOverviewKpis(scopeKey),
    radarScopeLabelJa,
    radarBaselineLabelJa,
    radarTitleJa,
    radarData: buildMockScopeRadarData(scopeKey, radarScopeLabelJa, radarBaselineLabelJa),
  };
}

export type AreaManagerMockBestPractice = {
  id: string;
  titleJa: string;
  summaryJa: string;
  /** Mock link to issue ids this practice targets. */
  addressesIssueIds: readonly string[];
  evidenceLabel: string;
};

export type AreaManagerMockPeerModel = {
  id: string;
  facilityNameJa: string;
  areaNameJa: string;
  themeJa: string;
  outcomeJa: string;
  /** Space-separated keywords for client-side search. */
  searchBlob: string;
};

export type AreaManagerSolutionsMockBundle = {
  issues: readonly AreaManagerMockFacilityIssue[];
  bestPractices: readonly AreaManagerMockBestPractice[];
  peerModels: readonly AreaManagerMockPeerModel[];
} & ScopeChartFields;

function areaNameVariantSeed(areaNameJa: string): number {
  let sum = 0;
  for (let i = 0; i < areaNameJa.length; i += 1) {
    sum += areaNameJa.charCodeAt(i) ?? 0;
  }
  return sum % 3;
}

/**
 * Mock bundle aggregated at エリア level (company HQ view — replace with API later).
 */
export function buildAreaManagerSolutionsMockBundleForArea(
  areaNameJa: string,
  facilityCount: number,
): AreaManagerSolutionsMockBundle {
  const variant = areaNameVariantSeed(areaNameJa);
  const issuePrefix = `area-${areaNameJa.replace(/\s+/g, "_")}`;

  const issuesCommon: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-spread`,
      titleJa: "エリア内施設間のばらつき",
      detailJa: `${String(facilityCount)}施設のうち、ホーム長・スタッフの指標がエリア中央値から大きく乖離している施設があります。平均値だけでは見えないリスクのため、優先度を付けた訪問支援が必要です。`,
      severity: "high",
      sourceLabel: "エリア集計（HL・施設スタッフ／モック）",
    },
    {
      id: `${issuePrefix}-mgr`,
      titleJa: "エリアMGRのキャパシティ",
      detailJa:
        "エリア定例やホーム長への伴走の頻度にばらつきがあり、調査後の改善バックログが、複数施設で同時にアラートが出た際に滞留しやすい状態です（モック）。",
      severity: "medium",
      sourceLabel: "運用ヒアリング（モック）",
    },
  ];

  const issuesA: readonly AreaManagerMockFacilityIssue[] = [
    ...issuesCommon,
    {
      id: `${issuePrefix}-hl`,
      titleJa: "HL意欲平均のエリア底上げ",
      detailJa:
        "全社平均と比べ、エリアのHL Q11（意欲）が低めです。ホーム長同士のピア支援と、施設横断の事務負荷の見直しが有効なテーマです。",
      severity: "high",
      sourceLabel: "HLアンケート（エリア平均／モック）",
    },
  ];

  const issuesB: readonly AreaManagerMockFacilityIssue[] = [
    ...issuesCommon,
    {
      id: `${issuePrefix}-staff`,
      titleJa: "スタッフテーマのエリア課題",
      detailJa:
        "「同僚」「メンタル」テーマのエリア平均が全社ベンチマークを下回っています。エリア内のメンター配置の基準が未整備です（モック）。",
      severity: "medium",
      sourceLabel: "施設スタッフアンケート（エリア平均／モック）",
    },
  ];

  const issuesC: readonly AreaManagerMockFacilityIssue[] = [
    ...issuesCommon,
    {
      id: `${issuePrefix}-warn`,
      titleJa: "要警戒HL比率のエリア集中",
      detailJa:
        "HL Q11≤2の比率が全社しきい値を超える施設が、エリア内の特定クラスターに偏っています。30〜60日のエリア横断キャンペーンが必要です（モック）。",
      severity: "high",
      sourceLabel: "HLアンケート（エリア集計／モック）",
    },
  ];

  const issues = variant === 0 ? issuesA : variant === 1 ? issuesB : issuesC;
  const scopeKey = `area-scope-${areaNameJa}`;
  const scopeFields = buildScopeChartFields(
    scopeKey,
    areaNameJa,
    `${String(facilityCount)}施設（モック）`,
    true,
    areaNameJa,
  );

  const bestPractices: readonly AreaManagerMockBestPractice[] = [
    {
      id: `${issuePrefix}-bp1`,
      titleJa: "「エリア定例」2週に1回＋改善バックログ",
      summaryJa:
        "エリア全体で追う指標を3つに絞り、MGRが進捗を共有。四半期ごとの改善テーマは最大2つに限定し、施策の分散を防ぎます（モック）。",
      addressesIssueIds: [issues[0]?.id ?? `${issuePrefix}-spread`],
      evidenceLabel: "全社運用ガイド（モック）",
    },
    {
      id: `${issuePrefix}-bp2`,
      titleJa: "同一エリア内の強弱施設ペアリング（相互訪問）",
      summaryJa:
        "ベンチマーク施設へホーム長・スタッフが1日訪問し、2週間後に再現できた行動を1つ共有。指標のばらつきが大きいクラスター向け（モック）。",
      addressesIssueIds: issues.slice(0, 2).map((i) => i.id),
      evidenceLabel: "エリア横断ナレッジ（モック）",
    },
    {
      id: `${issuePrefix}-bp3`,
      titleJa: "小規模「エリアイノベーション基金」でのパイロット",
      summaryJa:
        "ボードやハドルテンプレなど、現場の小さな試行をエリア単位で迅速承認。1期前後のアンケートで効果を測定します（モック）。",
      addressesIssueIds: [issues[issues.length - 1]?.id ?? `${issuePrefix}-spread`],
      evidenceLabel: "経営会議メモ（モック）",
    },
  ];

  const peerModels: readonly AreaManagerMockPeerModel[] = [
    {
      id: `${issuePrefix}-pm1`,
      facilityNameJa: "（エリア横断モデル）北陸ブロック運営会",
      areaNameJa: "北陸ブロック（参考）",
      themeJa: "ばらつき是正・標準化",
      outcomeJa: "3エリアでKPI分散指数を20%圧縮。ベスト施設の運用をブロック標準に昇格（モック）。",
      searchBlob: "ばらつき 標準化 ブロック 北陸 エリア",
    },
    {
      id: `${issuePrefix}-pm2`,
      facilityNameJa: "（他エリア）関東Aエリア・MGR定例テンプレ",
      areaNameJa: "関東Aエリア",
      themeJa: "HL意欲底上げ",
      outcomeJa: "全施設でHLピア週1を実施。エリア平均Q11が0.12改善（デモ値／モック）。",
      searchBlob: "関東 HL 意欲 エリア 定例",
    },
    {
      id: `${issuePrefix}-pm3`,
      facilityNameJa: `（同一エリア名サンプル）${areaNameJa} 内ベンチ`,
      areaNameJa,
      themeJa: "エリア内ベンチマーク共有",
      outcomeJa: "エリア内上位2施設の運用を四半期ごとに横展開（架空デモ）。",
      searchBlob: `${areaNameJa} ベンチ エリア 横展開`,
    },
  ];

  return { issues, bestPractices, peerModels, ...scopeFields };
}

/**
 * Deterministic mock bundle per facility (demo only — replace with API later).
 */
export function buildAreaManagerSolutionsMockBundle(
  areaNameJa: string,
  facility: FacilityRoster27Facility,
): AreaManagerSolutionsMockBundle {
  const variant = facility.index % 3;
  const issuePrefix = `f${String(facility.index)}`;

  const issuesA: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-i1`,
      titleJa: "スタッフ同士の連携不足",
      detailJa:
        "「同僚」テーマのスコアが低く、申し送りのばらつきや、小さな対立時の相談しづらさが自由記述に見られます。",
      severity: "high",
      sourceLabel: "施設スタッフアンケート（テーマ平均）",
    },
    {
      id: `${issuePrefix}-i2`,
      titleJa: "ホーム長のフォロー頻度",
      detailJa:
        "ホーム長からの信頼・見守りに関する設問がエリア中央値より低く、スタッフが率直に相談しにくい傾向があります。",
      severity: "medium",
      sourceLabel: "施設スタッフアンケート（設問群）",
    },
  ];

  const issuesB: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-i1`,
      titleJa: "理想と現場のギャップ",
      detailJa:
        "HLのQ1−Q2（理想と現実の差）が通常より大きく、ケアのビジョンがスタッフに十分伝わっていない可能性があります。",
      severity: "high",
      sourceLabel: "HLアンケート（理想・現実）",
    },
    {
      id: `${issuePrefix}-i2`,
      titleJa: "成長実感の低下",
      detailJa: "Q9（成長実感）がエリアベンチマークを下回り、改善の成果が見えにくい状態です。",
      severity: "medium",
      sourceLabel: "HLアンケート（Q9）",
    },
    {
      id: `${issuePrefix}-i3`,
      titleJa: "メンタル負荷の兆候",
      detailJa: "メンタル関連テーマとストレス設問が前期比で悪化傾向です。",
      severity: "medium",
      sourceLabel: "施設スタッフアンケート",
    },
  ];

  const issuesC: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-i1`,
      titleJa: "モチベーション低下（全般）",
      detailJa:
        "モチベーション関連テーマが低く、夜勤の偏りと、朝礼での具体的な承認不足が重なっている可能性があります。",
      severity: "high",
      sourceLabel: "施設スタッフアンケート",
    },
    {
      id: `${issuePrefix}-i2`,
      titleJa: "要警戒ホーム長の比率",
      detailJa: "HL Q11≤2の比率が全社警戒しきい値を上回っています。個別伴走を最優先してください。",
      severity: "high",
      sourceLabel: "HLアンケート（要警戒）",
    },
  ];

  const issues = variant === 0 ? issuesA : variant === 1 ? issuesB : issuesC;
  const scopeKey = `facility-scope-${String(facility.index)}`;
  const scopeFields = buildScopeChartFields(
    scopeKey,
    facility.facilityName,
    areaNameJa,
    false,
    areaNameJa,
  );

  const bestPractices: readonly AreaManagerMockBestPractice[] = [
    {
      id: `${issuePrefix}-bp1`,
      titleJa: "申し送り3問＋週替わりバディ",
      summaryJa:
        "シフト終了時、ホーム長がペアを指定し「優先・リスク・支援要請」の3問に回答。バディは週替えで関係の偏りを防ぎ、4週間後に再測定（モック）。",
      addressesIssueIds: [issues[0]?.id ?? `${issuePrefix}-i1`],
      evidenceLabel: "社内ナレッジDB（モック）",
    },
    {
      id: `${issuePrefix}-bp2`,
      titleJa: "HL–スタッフ1on1（15分／人／月）",
      summaryJa:
        "傾聴10分＋小さな改善アクション5分の定型アジェンダ。共通フォームに記録し、エリアMGRがレビュー（モック）。",
      addressesIssueIds: [
        issues[0]?.id ?? `${issuePrefix}-i1`,
        issues[1]?.id ?? `${issuePrefix}-i2`,
      ].filter(Boolean),
      evidenceLabel: "研修テンプレ（モック）",
    },
    {
      id: `${issuePrefix}-bp3`,
      titleJa: "「ビジョン→今日の行動」ボード",
      summaryJa:
        "理想と現実のギャップ低減：ビジョン1行＋シフトでできる具体行動3つ。ホーム長が週次で更新（モック）。",
      addressesIssueIds: issues.slice(0, 2).map((i) => i.id),
      evidenceLabel: "品質委員会共有資料（モック）",
    },
  ];

  const peerModels: readonly AreaManagerMockPeerModel[] = [
    {
      id: `${issuePrefix}-pm1`,
      facilityNameJa: "ケアホームみどり（関東Bエリア）",
      areaNameJa: "関東Bエリア",
      themeJa: "同僚連携・申し送り",
      outcomeJa: "6週間後、「同僚」テーマ＋0.35。「前勤情報不足」の記録が40%減（モック）。",
      searchBlob: "申し送り 同僚 みどり 関東 バディ",
    },
    {
      id: `${issuePrefix}-pm2`,
      facilityNameJa: "グループホームさくら台",
      areaNameJa: "近畿エリア",
      themeJa: "HL 1on1・信頼",
      outcomeJa: "1on1チェックリスト導入後、HLに相談しやすいと回答した割合が22ポイント改善（モック）。",
      searchBlob: "1on1 上司 信頼 さくら 近畿 HL",
    },
    {
      id: `${issuePrefix}-pm3`,
      facilityNameJa: "デイサービス陽だまり",
      areaNameJa: "九州エリア",
      themeJa: "ビジョンギャップの縮小",
      outcomeJa: "5分ハドル＋行動ボードで、HLのQ1−Q2平均が1期で0.18改善（モック）。",
      searchBlob: "ギャップ 理想 現実 陽だまり 九州 ハドル",
    },
    {
      id: `${issuePrefix}-pm4`,
      facilityNameJa: "介護付き有料老人ホーム桜ヶ丘（モデル棟）",
      areaNameJa,
      themeJa: "同一エリア内ベンチマーク（モック）",
      outcomeJa:
        "エリア内で指標が安定。相互訪問とホーム長同士の振り返り会を四半期ごとに実施（デモ用の架空事例）。",
      searchBlob: `${areaNameJa} ベンチ エリア 内 同行 桜ヶ丘`,
    },
  ];

  return { issues, bestPractices, peerModels, ...scopeFields };
}

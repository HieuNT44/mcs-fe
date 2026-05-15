import type { FacilityRoster27Facility } from "@/features/facilities";
import { computeHlSurveyQuestionAverages, formatHlSurveyAverageCell } from "@/features/hl-surveys/lib/hl-survey-column-averages";
import {
  STAFF_FACILITY_THEME_DEFS,
  computeStaffFacilityThemeSummaries,
  pickWorstStaffFacilityThemeSummaries,
  pickWorstStaffFacilityThemeSummariesInBadBand,
  type StaffFacilityThemeSummary,
} from "@/features/hl-surveys/lib/staff-facility-theme-groups";
import type { StaffFacilityThemeKey } from "@/features/hl-surveys/lib/staff-area-theme-table";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import type {
  AreaManagerMockBestPractice,
  AreaManagerMockFacilityIssue,
  AreaManagerMockIssueKpi,
  AreaManagerMockIssueRadarDatum,
  AreaManagerMockPeerModel,
  AreaManagerSolutionsMockBundle,
} from "./area-manager-solutions-mock";

const STAFF_THEME_AXIS_SHORT_JA: Readonly<Record<StaffFacilityThemeKey, string>> = {
  peers: "同僚",
  supervisor: "上司",
  culture: "組織文化",
  growth: "成長",
  motivation: "モチベ",
  mental_health: "メンタル",
};

const ISSUE_DETAIL_BY_THEME: Readonly<Record<StaffFacilityThemeKey, string>> = {
  peers:
    "同僚テーマの平均が低く、申し送りのばらつきや相談しづらさが懸念されます。シフト交代時の情報共有を見直してください。",
  supervisor:
    "上司（HL）テーマの平均が低く、スタッフがケアや負荷について率直に相談しにくい傾向があります。",
  culture:
    "組織文化・受容性の平均が低く、失敗報告やフィードバックのしやすさに課題が見られます。",
  growth: "成長・専門性テーマの平均が低く、日常業務での成長実感やスキル共有が不足しています。",
  motivation:
    "モチベーション関連の平均が低く、「この職場でやりたいこと」の共有や具体的な称賛が不足している可能性があります。",
  mental_health:
    "精神的な健康テーマの平均が低く、過度なストレスや負荷の兆候があります。シフト偏りと休息の確保を確認してください。",
};

const BEST_PRACTICE_BY_THEME: Readonly<
  Record<StaffFacilityThemeKey, Pick<AreaManagerMockBestPractice, "titleJa" | "summaryJa" | "evidenceLabel">>
> = {
  peers: {
    titleJa: "申し送り3問＋週替わりバディ",
    summaryJa:
      "シフト終了時に「優先・リスク・支援要請」の3問で申し送りを統一し、バディを週替えで配置。4週間後に同僚テーマを再測定します。",
    evidenceLabel: "当施設向けナレッジ（スタッフ調査連動）",
  },
  supervisor: {
    titleJa: "HL–スタッフ1on1（15分／人／月）",
    summaryJa:
      "傾聴10分＋小さな改善アクション5分の定型アジェンダ。共通フォームに記録し、次回までの約束を1件に絞ります。",
    evidenceLabel: "研修テンプレ（施設HL向け）",
  },
  culture: {
    titleJa: "週次5分ハドル＋匿名提案箱",
    summaryJa:
      "週1回、良かった点1つ・改善1つを全員で共有。匿名箱はHLが48時間以内に一次回答し、四半期でテーマを振り返ります。",
    evidenceLabel: "品質委員会共有資料",
  },
  growth: {
    titleJa: "OJT週目標＋ペア振り返り",
    summaryJa:
      "得意・苦手をペアで宣言し、週ごとに小さなスキル目標を1つ。月末に5分振り返りを実施します。",
    evidenceLabel: "エリア内ベンチ（モック）",
  },
  motivation: {
    titleJa: "週間マイクロゴール＋具体的称賛",
    summaryJa:
      "スタッフ一人ひとりの「今週やりたいこと」を朝礼で共有し、達成時は行動を具体的に称賛。モチベーション設問を追跡します。",
    evidenceLabel: "社内ナレッジDB",
  },
  mental_health: {
    titleJa: "負荷の見える化＋休息ルール",
    summaryJa:
      "残業・連勤・急なシフト変更を可視化し、閾値超過時はHLが代替シフトを調整。EAP・相談窓口を全員に再周知します。",
    evidenceLabel: "労務・安全ガイド",
  },
};

export type HomuchoFacilitySolutionsInput = {
  facility: FacilityRoster27Facility;
  areaNameJa: string;
  staffFacilityTable: HlSurveyLoadedTable | null;
  staffAreaTable: HlSurveyLoadedTable | null;
  thresholds: SurveyIndicatorThresholdsV1;
};

function summariesFromStaffTable(
  table: HlSurveyLoadedTable | null,
  thresholds: SurveyIndicatorThresholdsV1,
): StaffFacilityThemeSummary[] {
  if (table === null) {
    return [];
  }
  const averages = computeHlSurveyQuestionAverages(
    [...table.rows],
    table.columnKeys,
    table.columnTitles,
    "facility_staff",
  );
  return computeStaffFacilityThemeSummaries(
    averages,
    table.columnKeys.length,
    thresholds.staffThemeLikert,
  );
}

function areaAvgForTheme(
  areaSummaries: readonly StaffFacilityThemeSummary[],
  themeKey: string,
): number | null {
  const hit = areaSummaries.find((s) => s.key === themeKey);
  const avg = hit?.average;
  if (avg === null || avg === undefined || Number.isNaN(avg)) {
    return null;
  }
  return avg;
}

function severityForTheme(
  summary: StaffFacilityThemeSummary,
  rankIndex: number,
  badBelow: number,
): AreaManagerMockFacilityIssue["severity"] {
  const avg = summary.average;
  if (avg === null || Number.isNaN(avg)) {
    return "medium";
  }
  if (rankIndex === 0 || avg < badBelow - 0.25) {
    return "high";
  }
  if (summary.band === "bad") {
    return "medium";
  }
  return "low";
}

function buildIssueDetailJa(
  summary: StaffFacilityThemeSummary,
  areaSummaries: readonly StaffFacilityThemeSummary[],
  badBelow: number,
): string {
  const avg = summary.average;
  const base =
    ISSUE_DETAIL_BY_THEME[summary.key as StaffFacilityThemeKey] ??
    `${summary.labelJa}のテーマ平均が基準を下回っています。`;
  if (avg === null || Number.isNaN(avg)) {
    return base;
  }
  const facilityPart = `当施設のテーマ平均は ${formatHlSurveyAverageCell(avg)}/5`;
  const areaAvg = areaAvgForTheme(areaSummaries, summary.key);
  const areaPart =
    areaAvg !== null
      ? `、所属エリア平均 ${formatHlSurveyAverageCell(areaAvg)}/5`
      : "";
  const thresholdPart =
    summary.band === "bad"
      ? `（要注意基準 ${formatHlSurveyAverageCell(badBelow)} 未満）`
      : "";
  return `${base} ${facilityPart}${areaPart} です${thresholdPart}。`;
}

function themeToIssue(
  summary: StaffFacilityThemeSummary,
  rankIndex: number,
  areaSummaries: readonly StaffFacilityThemeSummary[],
  issuePrefix: string,
  badBelow: number,
): AreaManagerMockFacilityIssue {
  return {
    id: `${issuePrefix}-${summary.key}`,
    titleJa: summary.labelJa,
    detailJa: buildIssueDetailJa(summary, areaSummaries, badBelow),
    severity: severityForTheme(summary, rankIndex, badBelow),
    sourceLabel: "当施設スタッフアンケート（テーマ平均）",
  };
}

function buildStaffThemeRadarData(
  facilitySummaries: readonly StaffFacilityThemeSummary[],
  areaSummaries: readonly StaffFacilityThemeSummary[],
  facilityLabelJa: string,
  areaLabelJa: string,
): readonly AreaManagerMockIssueRadarDatum[] {
  const out: AreaManagerMockIssueRadarDatum[] = [];
  for (const def of STAFF_FACILITY_THEME_DEFS) {
    const question = STAFF_THEME_AXIS_SHORT_JA[def.key];
    const fAvg = facilitySummaries.find((s) => s.key === def.key)?.average;
    const aAvg = areaSummaries.find((s) => s.key === def.key)?.average;
    const pairs: { series: string; mean: number | null }[] = [
      { series: facilityLabelJa, mean: fAvg ?? null },
      { series: areaLabelJa, mean: aAvg ?? null },
    ];
    for (const { series, mean } of pairs) {
      if (mean === null || Number.isNaN(mean)) {
        continue;
      }
      const clamped = Math.min(5, Math.max(1, Math.round(mean * 100) / 100));
      out.push({
        question,
        series,
        mean: clamped,
        meanLabel: clamped.toFixed(2),
      });
    }
  }
  return out;
}

function buildOverviewKpisFromThemes(
  facilitySummaries: readonly StaffFacilityThemeSummary[],
  limit = 3,
): readonly AreaManagerMockIssueKpi[] {
  const worst = pickWorstStaffFacilityThemeSummaries(facilitySummaries, limit);
  return worst.flatMap((s) => {
    const avg = s.average;
    if (avg === null || Number.isNaN(avg)) {
      return [];
    }
    const short = STAFF_THEME_AXIS_SHORT_JA[s.key as StaffFacilityThemeKey] ?? s.labelJa;
    return [{ labelJa: short, valueJa: `${formatHlSurveyAverageCell(avg)}/5` }];
  });
}

function buildBestPracticesForIssues(
  issues: readonly AreaManagerMockFacilityIssue[],
  issuePrefix: string,
): readonly AreaManagerMockBestPractice[] {
  const seen = new Set<string>();
  const out: AreaManagerMockBestPractice[] = [];
  for (const issue of issues) {
    const themeKey = issue.id.replace(`${issuePrefix}-`, "") as StaffFacilityThemeKey;
    if (seen.has(themeKey)) {
      continue;
    }
    const template = BEST_PRACTICE_BY_THEME[themeKey];
    if (template === undefined) {
      continue;
    }
    seen.add(themeKey);
    out.push({
      id: `${issuePrefix}-bp-${themeKey}`,
      ...template,
      addressesIssueIds: [issue.id],
    });
  }
  if (out.length >= 2) {
    return out;
  }
  const fallbackKeys: StaffFacilityThemeKey[] = ["peers", "supervisor", "motivation"];
  for (const key of fallbackKeys) {
    if (out.length >= 3) {
      break;
    }
    if (seen.has(key)) {
      continue;
    }
    const template = BEST_PRACTICE_BY_THEME[key];
    if (template === undefined) {
      continue;
    }
    seen.add(key);
    const linked = issues.find((i) => i.id.endsWith(key))?.id;
    out.push({
      id: `${issuePrefix}-bp-${key}`,
      ...template,
      addressesIssueIds: linked !== undefined ? [linked] : [],
    });
  }
  return out;
}

function buildPeerModelsForFacility(
  facility: FacilityRoster27Facility,
  areaNameJa: string,
  issueThemes: readonly StaffFacilityThemeSummary[],
  issuePrefix: string,
): readonly AreaManagerMockPeerModel[] {
  const themeLabels = issueThemes.map((t) => t.labelJa).join(" ");
  const primaryKey = issueThemes[0]?.key as StaffFacilityThemeKey | undefined;
  const primaryShort =
    primaryKey !== undefined ? STAFF_THEME_AXIS_SHORT_JA[primaryKey] : "スタッフ";

  return [
    {
      id: `${issuePrefix}-pm1`,
      facilityNameJa: "ケアホームみどり（関東Bエリア）",
      areaNameJa: "関東Bエリア",
      themeJa: "同僚連携・申し送り",
      outcomeJa: "6週間後、「同僚」テーマ＋0.35。申し送り記録の不足が40%減（参考事例）。",
      searchBlob: `申し送り 同僚 バディ ${themeLabels}`,
    },
    {
      id: `${issuePrefix}-pm2`,
      facilityNameJa: "グループホームさくら台",
      areaNameJa: "近畿エリア",
      themeJa: "HL 1on1・信頼",
      outcomeJa: "1on1チェックリスト導入後、上司テーマが22ポイント改善（参考事例）。",
      searchBlob: `1on1 HL 上司 ${primaryShort} ${themeLabels}`,
    },
    {
      id: `${issuePrefix}-pm3`,
      facilityNameJa: `${areaNameJa} 内ベンチ（匿名）`,
      areaNameJa,
      themeJa: "同一エリア内の改善事例",
      outcomeJa:
        "エリア内上位施設の運用を四半期ごとに横展開。当施設と同テーマで改善サイクルを回した事例（参考）。",
      searchBlob: `${areaNameJa} ベンチ エリア ${facility.facilityName} ${themeLabels}`,
    },
  ];
}

function buildFallbackIssues(
  facility: FacilityRoster27Facility,
  issuePrefix: string,
): readonly AreaManagerMockFacilityIssue[] {
  const variant = facility.index % 3;
  const staffIssuesA: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-peers`,
      titleJa: "同僚との関係",
      detailJa: ISSUE_DETAIL_BY_THEME.peers,
      severity: "high",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
    {
      id: `${issuePrefix}-supervisor`,
      titleJa: "上司との関係",
      detailJa: ISSUE_DETAIL_BY_THEME.supervisor,
      severity: "medium",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
  ];
  const staffIssuesB: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-motivation`,
      titleJa: "モチベーションと目標",
      detailJa: ISSUE_DETAIL_BY_THEME.motivation,
      severity: "high",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
    {
      id: `${issuePrefix}-mental_health`,
      titleJa: "精神的な健康",
      detailJa: ISSUE_DETAIL_BY_THEME.mental_health,
      severity: "medium",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
    {
      id: `${issuePrefix}-culture`,
      titleJa: "組織文化と受容性",
      detailJa: ISSUE_DETAIL_BY_THEME.culture,
      severity: "medium",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
  ];
  const staffIssuesC: readonly AreaManagerMockFacilityIssue[] = [
    {
      id: `${issuePrefix}-growth`,
      titleJa: "成長と専門性",
      detailJa: ISSUE_DETAIL_BY_THEME.growth,
      severity: "high",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
    {
      id: `${issuePrefix}-peers`,
      titleJa: "同僚との関係",
      detailJa: ISSUE_DETAIL_BY_THEME.peers,
      severity: "medium",
      sourceLabel: "当施設スタッフアンケート（テーマ平均）",
    },
  ];
  if (variant === 0) {
    return staffIssuesA;
  }
  if (variant === 1) {
    return staffIssuesB;
  }
  return staffIssuesC;
}

/**
 * Issues, KPIs, radar, and countermeasures scoped to the facility a homelead (homucho) manages,
 * derived from facility staff survey themes when data is available.
 */
export function buildHomuchoFacilitySolutionsBundle(
  input: HomuchoFacilitySolutionsInput,
): AreaManagerSolutionsMockBundle {
  const { facility, areaNameJa, staffFacilityTable, staffAreaTable, thresholds } = input;
  const issuePrefix = `homucho-f${String(facility.index)}`;
  const facilityLabelJa = `${facility.facilityName}（当施設）`;
  const areaLabelJa = `${areaNameJa}平均`;

  const facilitySummaries = summariesFromStaffTable(staffFacilityTable, thresholds);
  const areaSummaries = summariesFromStaffTable(staffAreaTable, thresholds);
  const badBelow = thresholds.staffThemeLikert.badBelow;

  const worstBad = pickWorstStaffFacilityThemeSummariesInBadBand(facilitySummaries, 3);
  const worstMean = pickWorstStaffFacilityThemeSummaries(facilitySummaries, 3);
  const issueThemes = worstBad.length > 0 ? worstBad : worstMean;

  const issues: readonly AreaManagerMockFacilityIssue[] =
    issueThemes.length > 0
      ? issueThemes.map((s, i) =>
          themeToIssue(s, i, areaSummaries, issuePrefix, badBelow),
        )
      : buildFallbackIssues(facility, issuePrefix);

  const overviewKpis =
    facilitySummaries.length > 0
      ? buildOverviewKpisFromThemes(facilitySummaries)
      : ([
          { labelJa: "同僚", valueJa: "2.5/5" },
          { labelJa: "モチベ", valueJa: "2.8/5" },
          { labelJa: "メンタル", valueJa: "2.6/5" },
        ] satisfies readonly AreaManagerMockIssueKpi[]);

  const radarData = buildStaffThemeRadarData(
    facilitySummaries,
    areaSummaries,
    facilityLabelJa,
    areaLabelJa,
  );

  const fallbackThemeSummaries: StaffFacilityThemeSummary[] = issues.map((issue) => {
    const key = issue.id.replace(`${issuePrefix}-`, "");
    const def = STAFF_FACILITY_THEME_DEFS.find((d) => d.key === key);
    return {
      key,
      labelJa: issue.titleJa,
      questionIds: def?.questionIds ?? [],
      average: null,
      band: "empty",
    };
  });

  return {
    scopeNameJa: facility.facilityName,
    scopeMetaJa: areaNameJa,
    overviewKpis,
    radarScopeLabelJa: facilityLabelJa,
    radarBaselineLabelJa: areaLabelJa,
    radarTitleJa: "所属エリア平均とのテーマ比較（施設スタッフ）",
    radarData,
    issues,
    bestPractices: buildBestPracticesForIssues(issues, issuePrefix),
    peerModels: buildPeerModelsForFacility(
      facility,
      areaNameJa,
      issueThemes.length > 0 ? issueThemes : fallbackThemeSummaries,
      issuePrefix,
    ),
  };
}

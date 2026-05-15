"use client";

import { ExclamationCircleOutlined, QuestionCircleOutlined, WarningFilled } from "@ant-design/icons";
import type { PieConfig } from "@ant-design/plots";
import { Pie } from "@ant-design/plots";
import type { ColumnsType } from "antd/es/table";
import { Alert, Button, Card, Flex, Modal, Select, Space, Table, Tag, Tooltip } from "antd";
import { type ReactNode, useMemo, useState } from "react";

import {
  classifyHlIdealRealityGap,
  classifyHlLikertAverageHigherBetter,
  classifyHlLowMotivationWarningBand,
  classifyHlSurveyResponseParticipationBand,
  type HlOverviewBand,
} from "@/features/hl-surveys/lib/hl-manager-overview-bands";
import { formatHlSurveyAverageCell } from "@/features/hl-surveys/lib/hl-survey-column-averages";
import {
  listHlLowMotivationAlertRows,
  type HlLowMotivationAlertRow,
} from "@/features/hl-surveys/lib/hl-low-motivation-alert-rows";
import { buildHlDashboardEvalBadges } from "@/features/hl-surveys/lib/hl-dashboard-eval-badges";
import { computeHlManagerOverviewMetrics } from "@/features/hl-surveys/lib/hl-manager-overview-metrics";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import { facilityRoster27, type FacilityRoster27Area } from "@/features/facilities";
import { DivisionHlAreaInsightPanel } from "./division-hl-area-insight-panel";
import styles from "./division-hl-kpi-cards.module.scss";

export type SummaryBadgeTone = "danger" | "warning";

export function DivisionHlSummaryBadge({ tone, children }: { tone: SummaryBadgeTone; children: ReactNode }) {
  const toneClass = tone === "danger" ? styles.summaryBadgeDanger : styles.summaryBadgeWarning;
  const icon =
    tone === "danger" ? (
      <WarningFilled className={styles.summaryBadgeIcon} aria-hidden />
    ) : (
      <ExclamationCircleOutlined className={styles.summaryBadgeIcon} aria-hidden />
    );
  return (
    <span className={`${styles.summaryBadge} ${toneClass}`}>
      {icon}
      <span className={styles.summaryBadgeText}>{children}</span>
    </span>
  );
}

/** Mock survey waves (month unit). Newest first. Data merge is not wired yet — UI only. */
const MOCK_HL_SURVEY_PERIODS: readonly { id: string; sortKey: string; labelJa: string }[] = [
  { id: "2026-05", sortKey: "2026-05-01", labelJa: "2026年5月" },
  { id: "2026-04", sortKey: "2026-04-01", labelJa: "2026年4月" },
  { id: "2026-03", sortKey: "2026-03-01", labelJa: "2026年3月" },
  { id: "2026-02", sortKey: "2026-02-01", labelJa: "2026年2月" },
] as const;

const DEFAULT_LATEST_PERIOD_ID: string = MOCK_HL_SURVEY_PERIODS[0]?.id ?? "";

const DEFAULT_REGION_ID = "all";

export type DivisionSurveyRegionFilterOption = {
  value: string;
  label: string;
};

export type DivisionHlKpiCardsProps = {
  hlTable: HlSurveyLoadedTable;
  /** Second-newest HL survey document; when null, decline warnings are omitted. */
  hlTablePrevious?: HlSurveyLoadedTable | null;
  thresholds: SurveyIndicatorThresholdsV1;
  /** Area names from `facilityRoster27` (same source as `/facilities/roster`). */
  regionFilterOptions: readonly DivisionSurveyRegionFilterOption[];
  /** When true, hide the header region filter (e.g. area-manager dashboard is already scoped). */
  hideHeaderRegionFilter?: boolean;
  /** When set, HL area insight heatmap lists each home-lead respondent (CSV) in that roster area. */
  hlInsightScopedRosterArea?: FacilityRoster27Area | null;
  /** Full-company dashboard: エリア名 links open the MGR area-detail tab. */
  onDivisionAreaNameNavigateToMgrTab?: (areaNameJa: string) => void;
};

function bandArcColor(band: HlOverviewBand): string {
  switch (band) {
    case "bad":
      return "#FF4D4F";
    case "normal":
      return "#1677FF";
    case "good":
      return "#52C41A";
    default:
      return "#BFBFBF";
  }
}

function pctFromLikert5(value: number | null): number {
  if (value === null || Number.isNaN(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, (value / 5) * 100));
}

/** Smaller gap is better: map to 0–100 “health” fill for the ring. */
function pctFromIdealGap(gap: number | null): number {
  if (gap === null || Number.isNaN(gap)) {
    return 0;
  }
  const g = Math.max(0, gap);
  return Math.min(100, Math.max(0, 100 - Math.min(1, g / 2.2) * 100));
}

function pctFromWarnShare(count: number, valid: number): number {
  if (valid <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, (count / valid) * 100));
}

function MetricTooltipBody({ meaning, calculation }: { meaning: string; calculation: string }) {
  return (
    <div className={styles.tooltipBody}>
      <div className={styles.tooltipSection}>
        <span className={styles.tooltipLabel}>意味</span>
        <p className={styles.tooltipText}>{meaning}</p>
      </div>
      <div className={styles.tooltipSection}>
        <span className={styles.tooltipLabel}>算出</span>
        <p className={styles.tooltipText}>{calculation}</p>
      </div>
    </div>
  );
}

const PIE_TRACK_GRAY = "#E8E8E8";

type DonutPieSliceDatum = {
  key: "filled" | "rest";
  labelJa: string;
  /** Slice angle weight (sum should be 100). */
  value: number;
  tipPrimary: string;
  tipSecondary: string;
};

function DivisionHlKpiDonutPie({ arcColor, slices }: { arcColor: string; slices: DonutPieSliceDatum[] }) {
  const config: PieConfig = useMemo(() => {
    return {
      width: 128,
      height: 128,
      padding: 0,
      margin: 0,
      autoFit: false,
      data: slices,
      angleField: "value",
      colorField: "key",
      scale: {
        color: {
          domain: ["filled", "rest"],
          range: [arcColor, PIE_TRACK_GRAY],
        },
      },
      innerRadius: 0.68,
      radius: 1,
      legend: false,
      label: false,
      animate: false,
      tooltip: false,
      interaction: { tooltip: false },
    };
  }, [arcColor, slices]);

  return (
    <div className={styles.donutChart}>
      <Pie {...config} />
    </div>
  );
}

function cardClassForBand(band: HlOverviewBand): string {
  switch (band) {
    case "bad":
      return styles.cardBad;
    case "normal":
      return styles.cardNormal;
    case "good":
      return styles.cardGood;
    default:
      return styles.cardEmpty;
  }
}

function formatSignedDeltaNumber(delta: number, decimals: number): string {
  const factor = 10 ** decimals;
  const rounded = Math.round(delta * factor) / factor;
  if (rounded === 0) {
    return decimals === 0 ? "0" : (0).toFixed(decimals);
  }
  if (rounded > 0) {
    return `+${rounded.toFixed(decimals)}`;
  }
  return rounded.toFixed(decimals);
}

/** Absolute value formatted to fixed decimals (for 減：… lines). */
function formatDeltaMagnitude(delta: number, decimals: number): string {
  const factor = 10 ** decimals;
  const rounded = Math.round(Math.abs(delta) * factor) / factor;
  return rounded.toFixed(decimals);
}

export function HlMetricFooterTrendLine({
  delta,
  decimals,
  unitJa,
  /** When true, a higher count is worse (e.g. 要警戒件数): 増→red, 減→green. */
  invertTrendSemantics = false,
}: {
  delta: number;
  decimals: number;
  unitJa: string;
  invertTrendSemantics?: boolean;
}) {
  if (Number.isNaN(delta)) {
    return null;
  }
  if (Math.abs(delta) < 1e-9) {
    return (
      <span className={`${styles.metricCardTrendNote} ${styles.metricCardTrendFlat}`}>前回調査と同水準</span>
    );
  }
  if (delta > 1e-9) {
    const colorClass = invertTrendSemantics ? styles.metricCardTrendDown : styles.metricCardTrendUp;
    return (
      <span className={`${styles.metricCardTrendNote} ${colorClass}`}>
        増：{formatSignedDeltaNumber(delta, decimals)}
        {unitJa}（前回調査より）
      </span>
    );
  }
  const colorClass = invertTrendSemantics ? styles.metricCardTrendUp : styles.metricCardTrendDown;
  return (
    <span className={`${styles.metricCardTrendNote} ${colorClass}`}>
      減：{formatDeltaMagnitude(delta, decimals)}
      {unitJa}（前回調査より）
    </span>
  );
}

export function DivisionHlKpiCards({
  hlTable,
  hlTablePrevious = null,
  thresholds,
  regionFilterOptions,
  hideHeaderRegionFilter = false,
  hlInsightScopedRosterArea = null,
  onDivisionAreaNameNavigateToMgrTab,
}: DivisionHlKpiCardsProps) {
  const [selectedPeriodIds, setSelectedPeriodIds] = useState<string[]>(() => [DEFAULT_LATEST_PERIOD_ID]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>(DEFAULT_REGION_ID);
  const [lowMotivationListOpen, setLowMotivationListOpen] = useState(false);

  const regionSelectOptions = useMemo(
    () => [{ value: DEFAULT_REGION_ID, label: "すべて" }, ...regionFilterOptions],
    [regionFilterOptions],
  );

  const rosterAreaNameJaSet = useMemo(
    () => new Set(facilityRoster27.areas.map((a) => a.areaNameJa)),
    [],
  );

  const metrics = useMemo(
    () => computeHlManagerOverviewMetrics(hlTable.rows, hlTable.columnKeys, hlTable.columnTitles),
    [hlTable],
  );

  const lowMotivationAlertRows = useMemo(
    () => listHlLowMotivationAlertRows(hlTable.rows, hlTable.columnKeys, hlTable.columnTitles),
    [hlTable],
  );

  const {
    companyMotivationAvg,
    growthFeelingAvg,
    idealRealityGap,
    warningMotivationLe2Count,
    validMotivationResponseCount,
    validQ9ResponseCount,
    pairedQ1Q2NumericRowCount,
    idealRealityMeanQ1,
    idealRealityMeanQ2,
  } = metrics;

  const lik = thresholds.hlManagerLikert;
  const gapT = thresholds.hlIdealRealityGap;
  const warnT = thresholds.hlLowMotivationWarning;

  const motivationBand = classifyHlLikertAverageHigherBetter(companyMotivationAvg, lik);
  const growthBand = classifyHlLikertAverageHigherBetter(growthFeelingAvg, lik);
  const gapBand = classifyHlIdealRealityGap(idealRealityGap, gapT);
  const warnBand = classifyHlLowMotivationWarningBand(
    warningMotivationLe2Count,
    validMotivationResponseCount,
    warnT,
  );

  const responseDenominatorRows = hlTable.truncated ? hlTable.returnedRowCount : hlTable.totalDataRows;
  const responseCompletedCount = validMotivationResponseCount;
  const responsePct =
    responseDenominatorRows <= 0 ? 0 : (responseCompletedCount / responseDenominatorRows) * 100;
  const responseBand = classifyHlSurveyResponseParticipationBand(
    responseCompletedCount,
    responseDenominatorRows,
  );
  const responseCenterMain =
    responseDenominatorRows <= 0 ? "—" : String(responseCompletedCount);

  const prevMetrics = useMemo(() => {
    if (hlTablePrevious === null) {
      return null;
    }
    return computeHlManagerOverviewMetrics(
      hlTablePrevious.rows,
      hlTablePrevious.columnKeys,
      hlTablePrevious.columnTitles,
    );
  }, [hlTablePrevious]);

  const prevEvalSnapshot = useMemo(() => {
    if (prevMetrics === null || hlTablePrevious === null) {
      return null;
    }
    const responseDenominatorRowsPrev = hlTablePrevious.truncated
      ? hlTablePrevious.returnedRowCount
      : hlTablePrevious.totalDataRows;
    return {
      companyMotivationAvg: prevMetrics.companyMotivationAvg,
      growthFeelingAvg: prevMetrics.growthFeelingAvg,
      idealRealityGap: prevMetrics.idealRealityGap,
      warningMotivationLe2Count: prevMetrics.warningMotivationLe2Count,
      validMotivationResponseCount: prevMetrics.validMotivationResponseCount,
      responseDenominatorRows: responseDenominatorRowsPrev,
    };
  }, [prevMetrics, hlTablePrevious]);

  const currentEvalSnapshot = useMemo(
    () => ({
      companyMotivationAvg,
      growthFeelingAvg,
      idealRealityGap,
      warningMotivationLe2Count,
      validMotivationResponseCount,
      responseDenominatorRows,
    }),
    [
      companyMotivationAvg,
      growthFeelingAvg,
      idealRealityGap,
      warningMotivationLe2Count,
      validMotivationResponseCount,
      responseDenominatorRows,
    ],
  );

  const hlEvalBadges = useMemo(() => {
    const base = buildHlDashboardEvalBadges({
      bands: {
        response: responseBand,
        motivation: motivationBand,
        growth: growthBand,
        gap: gapBand,
        warn: warnBand,
      },
      current: currentEvalSnapshot,
      previous: prevEvalSnapshot,
    });
    // Example copy when previous-period table is not wired yet (same wording as real warnings).
    if (prevEvalSnapshot !== null) {
      return base;
    }
    return [
      ...base,
      {
        key: "mock-motivation-decrease",
        tone: "warning" as const,
        messageJa:
          "「全社意欲平均（5点満点）」は前回調査より0.12pt低下しています。内容を確認し、改善を進めてください。",
      },
    ];
  }, [
    responseBand,
    motivationBand,
    growthBand,
    gapBand,
    warnBand,
    currentEvalSnapshot,
    prevEvalSnapshot,
  ]);

  const gapText = formatHlSurveyAverageCell(idealRealityGap);
  const warnScoreText =
    validMotivationResponseCount === 0 ? "—" : `${String(warningMotivationLe2Count)} 件`;

  const motivationPct = pctFromLikert5(companyMotivationAvg);
  const growthPct = pctFromLikert5(growthFeelingAvg);
  const gapPct = pctFromIdealGap(idealRealityGap);
  const warnPct = pctFromWarnShare(warningMotivationLe2Count, validMotivationResponseCount);

  const motivationDisplay =
    companyMotivationAvg === null ? "—" : (Math.round(companyMotivationAvg * 100) / 100).toFixed(2);
  const growthDisplay =
    growthFeelingAvg === null ? "—" : (Math.round(growthFeelingAvg * 100) / 100).toFixed(2);
  const gapDisplay =
    idealRealityGap === null ? "—" : `${(Math.round(idealRealityGap * 100) / 100).toFixed(1)} pt`;

  const responsePieSlices = useMemo((): DonutPieSliceDatum[] => {
    const p = Math.min(100, Math.max(0, responsePct));
    const r = Math.max(0, 100 - p);
    const dash = "—";
    if (responseDenominatorRows <= 0) {
      return [
        { key: "filled", labelJa: "充足（リング）", value: p, tipPrimary: dash, tipSecondary: dash },
        { key: "rest", labelJa: "残り（リング）", value: r, tipPrimary: dash, tipSecondary: dash },
      ];
    }
    const miss = Math.max(0, responseDenominatorRows - responseCompletedCount);
    return [
      {
        key: "filled",
        labelJa: "充足（リング）",
        value: p,
        tipPrimary: `回答済: ${String(responseCompletedCount)} 名`,
        tipSecondary: `対象行: ${String(responseDenominatorRows)} 名`,
      },
      {
        key: "rest",
        labelJa: "残り（リング）",
        value: r,
        tipPrimary: `未取得: ${String(miss)} 名`,
        tipSecondary: `対象行: ${String(responseDenominatorRows)} 名`,
      },
    ];
  }, [responsePct, responseDenominatorRows, responseCompletedCount]);

  const motivationPieSlices = useMemo((): DonutPieSliceDatum[] => {
    const p = Math.min(100, Math.max(0, motivationPct));
    const r = Math.max(0, 100 - p);
    const scoreLine =
      companyMotivationAvg === null ? "平均: —" : `平均: ${motivationDisplay}（5点満点）`;
    const peopleLine = `有効回答: ${String(validMotivationResponseCount)} 名`;
    return [
      { key: "filled", labelJa: "充足（リング）", value: p, tipPrimary: scoreLine, tipSecondary: peopleLine },
      { key: "rest", labelJa: "残り（リング）", value: r, tipPrimary: scoreLine, tipSecondary: peopleLine },
    ];
  }, [motivationPct, companyMotivationAvg, motivationDisplay, validMotivationResponseCount]);

  const growthPieSlices = useMemo((): DonutPieSliceDatum[] => {
    const p = Math.min(100, Math.max(0, growthPct));
    const r = Math.max(0, 100 - p);
    const scoreLine = growthFeelingAvg === null ? "平均: —" : `平均: ${growthDisplay}（5点満点）`;
    const peopleLine = `有効回答: ${String(validQ9ResponseCount)} 名`;
    return [
      { key: "filled", labelJa: "充足（リング）", value: p, tipPrimary: scoreLine, tipSecondary: peopleLine },
      { key: "rest", labelJa: "残り（リング）", value: r, tipPrimary: scoreLine, tipSecondary: peopleLine },
    ];
  }, [growthPct, growthFeelingAvg, growthDisplay, validQ9ResponseCount]);

  const gapPieSlices = useMemo((): DonutPieSliceDatum[] => {
    const p = Math.min(100, Math.max(0, gapPct));
    const r = Math.max(0, 100 - p);
    const scoreLine =
      idealRealityGap === null ? "ギャップ: —" : `ギャップ: ${(Math.round(idealRealityGap * 100) / 100).toFixed(1)} pt`;
    const peopleLine = `双方数値行: ${String(pairedQ1Q2NumericRowCount)} 名`;
    return [
      { key: "filled", labelJa: "充足（リング）", value: p, tipPrimary: scoreLine, tipSecondary: peopleLine },
      { key: "rest", labelJa: "残り（リング）", value: r, tipPrimary: scoreLine, tipSecondary: peopleLine },
    ];
  }, [gapPct, idealRealityGap, pairedQ1Q2NumericRowCount]);

  const warnPieSlices = useMemo((): DonutPieSliceDatum[] => {
    const p = Math.min(100, Math.max(0, warnPct));
    const r = Math.max(0, 100 - p);
    const dash = "—";
    if (validMotivationResponseCount <= 0) {
      return [
        { key: "filled", labelJa: "警戒（リング）", value: p, tipPrimary: dash, tipSecondary: dash },
        { key: "rest", labelJa: "残り（リング）", value: r, tipPrimary: dash, tipSecondary: dash },
      ];
    }
    const other = Math.max(0, validMotivationResponseCount - warningMotivationLe2Count);
    return [
      {
        key: "filled",
        labelJa: "警戒（リング）",
        value: p,
        tipPrimary: `要警戒（2以下）: ${String(warningMotivationLe2Count)} 件`,
        tipSecondary: `有効回答: ${String(validMotivationResponseCount)} 名`,
      },
      {
        key: "rest",
        labelJa: "残り（リング）",
        value: r,
        tipPrimary: `その他: ${String(other)} 件`,
        tipSecondary: `有効回答: ${String(validMotivationResponseCount)} 名`,
      },
    ];
  }, [warnPct, warningMotivationLe2Count, validMotivationResponseCount]);

  const responseCountFooterJa =
    responseDenominatorRows <= 0
      ? "従事者数：—"
      : `従事者数：${String(responseCompletedCount)}/${String(responseDenominatorRows)} 名`;

  const motivationAvgFooterJa =
    companyMotivationAvg === null ? "平均点：—" : `平均点：${motivationDisplay}/5`;

  const growthAvgFooterJa =
    growthFeelingAvg === null ? "平均点：—" : `平均点：${growthDisplay}/5`;

  /** Q1 and Q2 means (1 decimal), same one-line pattern as 従事者数：a/b 名. */
  const gapMeansFooterJa =
    idealRealityMeanQ1 === null || idealRealityMeanQ2 === null
      ? "—"
      : `設問1・2平均：${(Math.round(idealRealityMeanQ1 * 10) / 10).toFixed(1)}/${(Math.round(idealRealityMeanQ2 * 10) / 10).toFixed(1)}点`;

  const footerTrendNotes = useMemo(() => {
    if (prevEvalSnapshot === null) {
      return {
        response: <HlMetricFooterTrendLine delta={8} decimals={0} unitJa="名" />,
        motivation: <HlMetricFooterTrendLine delta={-0.12} decimals={2} unitJa="pt" />,
        growth: <HlMetricFooterTrendLine delta={0.06} decimals={2} unitJa="pt" />,
        gap: <HlMetricFooterTrendLine delta={0.2} decimals={1} unitJa="pt" />,
        warn: <HlMetricFooterTrendLine delta={4} decimals={0} unitJa="件" invertTrendSemantics />,
      };
    }
    const z = prevEvalSnapshot;
    const dValid = responseCompletedCount - z.validMotivationResponseCount;
    const responseLine = <HlMetricFooterTrendLine delta={dValid} decimals={0} unitJa="名" />;

    let motivationLine: ReactNode = null;
    if (
      companyMotivationAvg !== null &&
      z.companyMotivationAvg !== null &&
      !Number.isNaN(companyMotivationAvg) &&
      !Number.isNaN(z.companyMotivationAvg)
    ) {
      const d = companyMotivationAvg - z.companyMotivationAvg;
      motivationLine = <HlMetricFooterTrendLine delta={d} decimals={2} unitJa="pt" />;
    }

    let growthLine: ReactNode = null;
    if (
      growthFeelingAvg !== null &&
      z.growthFeelingAvg !== null &&
      !Number.isNaN(growthFeelingAvg) &&
      !Number.isNaN(z.growthFeelingAvg)
    ) {
      const d = growthFeelingAvg - z.growthFeelingAvg;
      growthLine = <HlMetricFooterTrendLine delta={d} decimals={2} unitJa="pt" />;
    }

    let gapLine: ReactNode = null;
    if (
      idealRealityGap !== null &&
      z.idealRealityGap !== null &&
      !Number.isNaN(idealRealityGap) &&
      !Number.isNaN(z.idealRealityGap)
    ) {
      const d = idealRealityGap - z.idealRealityGap;
      gapLine = <HlMetricFooterTrendLine delta={d} decimals={1} unitJa="pt" />;
    }

    let warnLine: ReactNode = null;
    if (validMotivationResponseCount > 0 && z.validMotivationResponseCount > 0) {
      const d = warningMotivationLe2Count - z.warningMotivationLe2Count;
      warnLine = <HlMetricFooterTrendLine delta={d} decimals={0} unitJa="件" invertTrendSemantics />;
    }

    return {
      response: responseLine,
      motivation: motivationLine,
      growth: growthLine,
      gap: gapLine,
      warn: warnLine,
    };
  }, [
    prevEvalSnapshot,
    responseCompletedCount,
    companyMotivationAvg,
    growthFeelingAvg,
    idealRealityGap,
    warningMotivationLe2Count,
    validMotivationResponseCount,
  ]);

  const lowMotivationTableColumns: ColumnsType<HlLowMotivationAlertRow> = useMemo(
    () => [
      {
        title: "エリア／事業所",
        key: "loc",
        width: 220,
        render: (_: unknown, row) => (
          <div className={styles.locCell}>
            <div className={styles.locRegion}>
              {row.area !== "" ? (
                onDivisionAreaNameNavigateToMgrTab !== undefined && rosterAreaNameJaSet.has(row.area) ? (
                  <Button
                    type="link"
                    className={styles.areaNameNavLink}
                    onClick={() => {
                      onDivisionAreaNameNavigateToMgrTab(row.area);
                    }}
                  >
                    {row.area}
                  </Button>
                ) : (
                  row.area
                )
              ) : (
                "—"
              )}
            </div>
            <div className={styles.locFacility}>{row.facility !== "" ? row.facility : "—"}</div>
          </div>
        ),
      },
      {
        title: "氏名",
        dataIndex: "fullName",
        key: "name",
        width: 160,
        render: (v: string) => <span className={styles.nameCell}>{v !== "" ? v : "—"}</span>,
      },
      {
        title: "意欲",
        dataIndex: "motivation",
        key: "motivation",
        width: 100,
        align: "center",
        render: (m: number) => <span className={styles.motivationBadge}>{String(m)}</span>,
      },
      {
        title: "主なストレス要因",
        dataIndex: "stressTags",
        key: "stressTags",
        render: (tags: string[]) =>
          tags.length === 0 ? (
            <span className={styles.cellMuted}>—</span>
          ) : (
            <div className={styles.challengeTags}>
              {tags.map((t, idx) => (
                <Tag key={`${String(idx)}-${t}`} className={styles.challengeTag}>
                  {t}
                </Tag>
              ))}
            </div>
          ),
      },
      {
        title: "対応",
        key: "action",
        width: 200,
        align: "center",
        render: () => (
          <Button type="link" className={styles.countermeasureLink}>
            対策を見る
          </Button>
        ),
      },
    ],
    [onDivisionAreaNameNavigateToMgrTab, rosterAreaNameJaSet],
  );

  const lowMotivationListFooter = (
    <Button
      type="link"
      className={styles.warnListLink}
      onClick={() => {
        setLowMotivationListOpen(true);
      }}
    >
      一覧を表示
    </Button>
  );

  const renderMetricCard = (
    band: HlOverviewBand,
    titleJa: string,
    centerMain: string,
    tooltip: { meaning: string; calculation: string },
    chartOptions: {
      pieSlices: DonutPieSliceDatum[];
      unitSuffix?: string;
    },
    footer?: ReactNode,
    trendNote?: ReactNode | null,
  ) => (
    <div className={`${styles.metricCard} ${cardClassForBand(band)}`}>
      <div className={styles.cardTitleRow}>
        <div className={styles.cardTitle} title={titleJa}>
          {titleJa}
        </div>
        <Tooltip
          color="#FFFFFF"
          title={<MetricTooltipBody meaning={tooltip.meaning} calculation={tooltip.calculation} />}
          placement="topLeft"
          styles={{ root: { maxWidth: 440 } }}
        >
          <QuestionCircleOutlined className={styles.titleInfoIcon} aria-label="指標の説明" />
        </Tooltip>
      </div>
      <div className={styles.gaugeBlock}>
        <div className={styles.donutWrap}>
          <DivisionHlKpiDonutPie arcColor={bandArcColor(band)} slices={chartOptions.pieSlices} />
          <div className={styles.centerStack}>
            <div className={styles.centerValueRow}>
              <span className={styles.mainScore}>{centerMain}</span>
              {chartOptions.unitSuffix !== undefined &&
              chartOptions.unitSuffix !== "" &&
              centerMain !== "—" ? (
                <span className={styles.mainScoreSuffix}>{chartOptions.unitSuffix}</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <div
        className={styles.metricCardFooter}
        {...(footer == null && trendNote == null ? { "aria-hidden": true } : {})}
      >
        {footer !== undefined && footer !== null ? (
          typeof footer === "string" || typeof footer === "number" ? (
            <span className={styles.metricCardFooterText}>{footer}</span>
          ) : (
            <div className={styles.metricCardFooterBody}>{footer}</div>
          )
        ) : null}
        {trendNote !== undefined && trendNote !== null ? <div>{trendNote}</div> : null}
      </div>
    </div>
  );

  const cardTitleNode = (
    <div className={styles.cardHead}>
      <div className={styles.cardHeadRow}>
        <span className={styles.cardHeadTitle}>ホームリード調査</span>
        <div className={styles.cardHeadFilters}>
          {hideHeaderRegionFilter ? null : (
            <Select
              className={styles.regionSelectHeader}
              aria-label="地域で絞り込み"
              value={selectedRegionId}
              onChange={(id) => {
                setSelectedRegionId(typeof id === "string" && id !== "" ? id : DEFAULT_REGION_ID);
              }}
              options={regionSelectOptions}
              showSearch
              optionFilterProp="label"
              popupMatchSelectWidth={280}
            />
          )}
          <Select
            mode="multiple"
            allowClear
            className={styles.periodSelectHeader}
            placeholder="調査期間"
            aria-label="調査期間で絞り込み"
            options={MOCK_HL_SURVEY_PERIODS.map((p) => ({ label: p.labelJa, value: p.id }))}
            value={selectedPeriodIds}
            onChange={(ids) => {
              if (ids.length === 0) {
                setSelectedPeriodIds([DEFAULT_LATEST_PERIOD_ID]);
              } else {
                setSelectedPeriodIds(ids);
              }
            }}
            maxTagCount="responsive"
            popupMatchSelectWidth={280}
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Card
        className={`DivisionHlKpiCards ${styles.outerCard}`}
        title={cardTitleNode}
        styles={{
          header: {
            fontSize: 16,
            paddingTop: 14,
            paddingBottom: 14,
            paddingInline: 20,
          },
        }}
      >
        {hlEvalBadges.length > 0 ? (
          <div className={styles.summaryBadgeStrip}>
            {hlEvalBadges.map((b) => (
              <DivisionHlSummaryBadge key={b.key} tone={b.tone}>
                {b.messageJa}
              </DivisionHlSummaryBadge>
            ))}
          </div>
        ) : null}
        <div className={styles.grid}>
        {renderMetricCard(
          responseBand,
          "総回答数",
          responseCenterMain,
          {
            meaning:
              "設問11（現在のモチベーション）が数値として読み取れた回答行の件数です。他の主要指標の集計でも、同一の基準で有効回答として扱います。",
            calculation: hlTable.truncated
              ? `設問11が数値として読み取れる行を件数します。表示行数の上限のため先頭${String(
                  hlTable.returnedRowCount,
                )}行のみを読み込んでいます（ファイル全体のデータ行は${String(hlTable.totalDataRows)}行）。`
              : "設問11が数値として読み取れる行を件数します。",
          },
          {
            pieSlices: responsePieSlices,
            unitSuffix: "名",
          },
          responseCountFooterJa,
          footerTrendNotes.response,
        )}
        {renderMetricCard(
          motivationBand,
          "全社意欲平均（5点満点）",
          motivationDisplay,
          {
            meaning:
              "全社のホーム長（HL）が回答した「現在のモチベーション」の水準を、1つの数値で把握するための指標です。高いほど意欲が高い傾向があると解釈できます。",
            calculation:
              "設問11（1〜5点の数値）について、数値として解釈できる回答のみを用い、その算術平均を求めます。",
          },
          {
            pieSlices: motivationPieSlices,
          },
          motivationAvgFooterJa,
          footerTrendNotes.motivation,
        )}
        {renderMetricCard(
          growthBand,
          "成長実感（Q9）平均",
          growthDisplay,
          {
            meaning:
              "HL個人が「仕事を通じて成長できている」とどれほど実感しているかの、全体の傾向を示します。ケア現場での育成やキャリア実感の把握に使えます。",
            calculation: "設問9（1〜5点）について、数値として解釈できる回答のみの算術平均です。",
          },
          {
            pieSlices: growthPieSlices,
          },
          growthAvgFooterJa,
          footerTrendNotes.growth,
        )}
        {renderMetricCard(
          gapBand,
          "全体 理想・現実ギャップ",
          gapText === "—" ? "—" : gapDisplay,
          {
            meaning:
              "「理想として掲げる事業所ビジョン（設問1）」と「現場での浸透度（設問2）」の平均の差を表します。差が大きいほど、理想と現場認識の乖離が大きい可能性があります。",
            calculation:
              "設問1の算術平均 − 設問2の算術平均（いずれも数値として解釈できる回答のみ）。",
          },
          {
            pieSlices: gapPieSlices,
          },
          gapMeansFooterJa,
          footerTrendNotes.gap,
        )}
        {renderMetricCard(
          warnBand,
          "要警戒（意欲2以下）",
          warnScoreText,
          {
            meaning:
              "意欲が著しく低い（2点以下）と回答した件数です。フォローや面談の優先度を検討する際の目安にできます。",
            calculation:
              "設問11を数値として読み取れる回答のうち、値が2以下の行を件数します。「有効回答」は、設問11が数値として解釈できた行数です。",
          },
          {
            pieSlices: warnPieSlices,
          },
          lowMotivationListFooter,
          footerTrendNotes.warn,
        )}
      </div>
      <DivisionHlAreaInsightPanel
        hlTable={hlTable}
        areas={facilityRoster27.areas}
        thresholds={thresholds}
        scopedRosterArea={hlInsightScopedRosterArea}
        onDivisionAreaNameNavigateToMgrTab={onDivisionAreaNameNavigateToMgrTab}
      />
    </Card>
      <Modal
        centered
        title="要注意メンバー一覧"
        open={lowMotivationListOpen}
        onCancel={() => {
          setLowMotivationListOpen(false);
        }}
        footer={
          <Flex justify="flex-end">
            <Button
              type="primary"
              onClick={() => {
                setLowMotivationListOpen(false);
              }}
            >
              閉じる
            </Button>
          </Flex>
        }
        width={960}
      >
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Alert
            showIcon
            type="error"
            message="モチベーション（設問11）が2以下のメンバーです。密なフォロー・面談の優先度をご検討ください。"
          />
          <Table<HlLowMotivationAlertRow>
            bordered
            size="small"
            rowKey="key"
            columns={lowMotivationTableColumns}
            dataSource={lowMotivationAlertRows}
            pagination={{ pageSize: 10, showSizeChanger: false }}
            scroll={{ x: "max-content" }}
            locale={{ emptyText: "該当するメンバーはいません。" }}
          />
        </Space>
      </Modal>
    </>
  );
}

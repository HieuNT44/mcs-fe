"use client";

import { QuestionCircleOutlined } from "@ant-design/icons";
import type { PieConfig } from "@ant-design/plots";
import { Pie } from "@ant-design/plots";
import { Card, Select, Tooltip } from "antd";
import { type ReactNode, useMemo, useState } from "react";

import { facilityRoster27, type FacilityRoster27Area } from "@/features/facilities";
import { computeHlSurveyQuestionAverages, formatHlSurveyAverageCell } from "@/features/hl-surveys/lib/hl-survey-column-averages";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import { buildStaffDashboardEvalBadges } from "@/features/hl-surveys/lib/staff-dashboard-eval-badges";
import {
  computeStaffFacilityThemeSummaries,
  type StaffFacilityThemeBand,
  type StaffFacilityThemeSummary,
} from "@/features/hl-surveys/lib/staff-facility-theme-groups";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import type { DivisionSurveyRegionFilterOption } from "./division-hl-kpi-cards";
import { DivisionHlSummaryBadge, HlMetricFooterTrendLine } from "./division-hl-kpi-cards";
import { DivisionStaffAreaInsightPanel } from "./division-staff-area-insight-panel";
import styles from "./division-hl-kpi-cards.module.scss";

const MOCK_SURVEY_PERIODS: readonly { id: string; labelJa: string }[] = [
  { id: "2026-05", labelJa: "2026年5月" },
  { id: "2026-04", labelJa: "2026年4月" },
  { id: "2026-03", labelJa: "2026年3月" },
  { id: "2026-02", labelJa: "2026年2月" },
] as const;

const DEFAULT_PERIOD_ID: string = MOCK_SURVEY_PERIODS[0]?.id ?? "";

const DEFAULT_REGION_ID = "all";

export type DivisionStaffKpiCardsProps = {
  staffTable: HlSurveyLoadedTable;
  /** Second-newest staff survey document; when null, period footers use demo deltas and a sample warning badge is shown. */
  staffTablePrevious?: HlSurveyLoadedTable | null;
  /**
   * Full (unscoped) staff table for the area heatmap / rankings when `staffInsightScopedRosterArea` is set.
   * Defaults to `staffTable`. Use the national document so facility bucketing matches roster even if the parent passes a sliced table for KPI cards.
   */
  staffInsightSourceTable?: HlSurveyLoadedTable | null;
  thresholds: SurveyIndicatorThresholdsV1;
  regionFilterOptions: readonly DivisionSurveyRegionFilterOption[];
  hideHeaderRegionFilter?: boolean;
  /** When set (area manager), staff heatmap ranks facilities in this roster area. */
  staffInsightScopedRosterArea?: FacilityRoster27Area | null;
  /** Homelead: anonymized staff heatmap and facility weak/decrease insight tables. */
  staffInsightAnonymousEmployees?: boolean;
  /** Full-company dashboard: エリア名 in ranking tables jumps to MGR area-detail tab. */
  onDivisionAreaNameNavigateToMgrTab?: (areaNameJa: string) => void;
};

/** Demo deltas per theme when `staffTablePrevious` is not wired (same role as HL card mock footers). */
const MOCK_STAFF_THEME_DELTAS: Readonly<Record<string, number>> = {
  peers: -0.08,
  supervisor: 0.05,
  culture: -0.11,
  growth: 0.06,
  motivation: -0.12,
  mental_health: 0.03,
};

const PIE_TRACK_GRAY = "#E8E8E8";

type DonutPieSliceDatum = {
  key: "filled" | "rest";
  labelJa: string;
  value: number;
  tipPrimary: string;
  tipSecondary: string;
};

function bandArcColor(band: StaffFacilityThemeBand): string {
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

function StaffThemeDonutPie({ arcColor, slices }: { arcColor: string; slices: DonutPieSliceDatum[] }) {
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

function pctFromLikert5(value: number | null): number {
  if (value === null || Number.isNaN(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, (value / 5) * 100));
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

function cardClassForBand(band: StaffFacilityThemeBand): string {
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

export function DivisionStaffKpiCards({
  staffTable,
  staffTablePrevious = null,
  staffInsightSourceTable = null,
  thresholds,
  regionFilterOptions,
  hideHeaderRegionFilter = false,
  staffInsightScopedRosterArea = null,
  staffInsightAnonymousEmployees = false,
  onDivisionAreaNameNavigateToMgrTab,
}: DivisionStaffKpiCardsProps) {
  const [selectedPeriodIds, setSelectedPeriodIds] = useState<string[]>(() => [DEFAULT_PERIOD_ID]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>(DEFAULT_REGION_ID);

  const regionSelectOptions = useMemo(
    () => [{ value: DEFAULT_REGION_ID, label: "すべて" }, ...regionFilterOptions],
    [regionFilterOptions],
  );

  const likert = thresholds.staffThemeLikert;

  const themeSummaries = useMemo(() => {
    if (staffTable == null || staffTable.rows == null) {
      return [];
    }
    const averages = computeHlSurveyQuestionAverages(
      staffTable.rows,
      staffTable.columnKeys,
      staffTable.columnTitles,
      "facility_staff",
    );
    return computeStaffFacilityThemeSummaries(averages, staffTable.columnKeys.length, likert);
  }, [staffTable, likert]);

  const prevThemeSummaries = useMemo((): StaffFacilityThemeSummary[] | null => {
    if (staffTablePrevious === null || staffTablePrevious.rows == null) {
      return null;
    }
    const averages = computeHlSurveyQuestionAverages(
      staffTablePrevious.rows,
      staffTablePrevious.columnKeys,
      staffTablePrevious.columnTitles,
      "facility_staff",
    );
    return computeStaffFacilityThemeSummaries(averages, staffTablePrevious.columnKeys.length, likert);
  }, [staffTablePrevious, likert]);

  const staffEvalBadges = useMemo(() => {
    const base = buildStaffDashboardEvalBadges({
      themes: themeSummaries,
      previousThemes: prevThemeSummaries,
    });
    if (prevThemeSummaries !== null) {
      return base;
    }
    return [
      ...base,
      {
        key: "mock-staff-theme-decrease",
        tone: "warning" as const,
        messageJa:
          "「モチベーションと目標」のテーマ平均（5点満点）は前回調査より0.12pt低下しています。内容を確認し、改善を進めてください。",
      },
    ];
  }, [themeSummaries, prevThemeSummaries]);

  const themeFooterTrendByKey = useMemo(() => {
    const map = new Map<string, ReactNode>();
    if (prevThemeSummaries === null) {
      for (const t of themeSummaries) {
        if (t.average === null) {
          map.set(t.key, null);
          continue;
        }
        const delta = MOCK_STAFF_THEME_DELTAS[t.key] ?? 0;
        map.set(
          t.key,
          <HlMetricFooterTrendLine delta={delta} decimals={2} unitJa="pt" />,
        );
      }
      return map;
    }
    const prevByKey = new Map(prevThemeSummaries.map((p) => [p.key, p]));
    for (const t of themeSummaries) {
      const p = prevByKey.get(t.key);
      if (t.average === null || p === undefined || p.average === null || Number.isNaN(t.average) || Number.isNaN(p.average)) {
        map.set(t.key, null);
        continue;
      }
      const d = t.average - p.average;
      map.set(t.key, <HlMetricFooterTrendLine delta={d} decimals={2} unitJa="pt" />);
    }
    return map;
  }, [themeSummaries, prevThemeSummaries]);

  const pieSlicesForTheme = useMemo(() => {
    const map = new Map<string, DonutPieSliceDatum[]>();
    for (const t of themeSummaries) {
      const p = pctFromLikert5(t.average);
      const r = Math.max(0, 100 - p);
      const dash = "—";
      if (t.average === null) {
        map.set(t.key, [
          { key: "filled", labelJa: "充足（リング）", value: p, tipPrimary: dash, tipSecondary: dash },
          { key: "rest", labelJa: "残り（リング）", value: r, tipPrimary: dash, tipSecondary: dash },
        ]);
        continue;
      }
      const avgText = (Math.round(t.average * 100) / 100).toFixed(2);
      map.set(t.key, [
        {
          key: "filled",
          labelJa: "充足（リング）",
          value: p,
          tipPrimary: `テーマ平均: ${avgText}（5点満点）`,
          tipSecondary: `関連設問: ${t.questionIds.join("、")}`,
        },
        {
          key: "rest",
          labelJa: "残り（リング）",
          value: r,
          tipPrimary: `テーマ平均: ${avgText}（5点満点）`,
          tipSecondary: `関連設問: ${t.questionIds.join("、")}`,
        },
      ]);
    }
    return map;
  }, [themeSummaries]);

  const themeFooterJa = (t: StaffFacilityThemeSummary): string => {
    if (t.average === null) {
      return "テーマ平均：—";
    }
    return `テーマ平均：${formatHlSurveyAverageCell(t.average)}/5`;
  };

  const renderThemeCard = (t: StaffFacilityThemeSummary) => {
    const slices = pieSlicesForTheme.get(t.key) ?? [];
    const centerMain = t.average === null ? "—" : (Math.round(t.average * 100) / 100).toFixed(2);
    const meaning = `「${t.labelJa}」に属する設問群について、職場実感（1〜5点）の平均を示します。高いほど良好な傾向と解釈できます。`;
    const calculation = `設問 ${t.questionIds.join("、")} の数値として解釈できる回答のみを用い、その算術平均を求めます。`;
    const trendNote = themeFooterTrendByKey.get(t.key);
    const footer: ReactNode = <span className={styles.metricCardFooterText}>{themeFooterJa(t)}</span>;

    return (
      <div key={t.key} className={`${styles.metricCard} ${cardClassForBand(t.band)}`}>
        <div className={styles.cardTitleRow}>
          <div className={styles.cardTitle} title={t.labelJa}>
            {t.labelJa}
          </div>
          <Tooltip
            color="#FFFFFF"
            title={<MetricTooltipBody meaning={meaning} calculation={calculation} />}
            placement="topLeft"
            styles={{ root: { maxWidth: 440 } }}
          >
            <QuestionCircleOutlined className={styles.titleInfoIcon} aria-label="指標の説明" />
          </Tooltip>
        </div>
        <div className={styles.gaugeBlock}>
          <div className={styles.donutWrap}>
            <StaffThemeDonutPie arcColor={bandArcColor(t.band)} slices={slices} />
            <div className={styles.centerStack}>
              <div className={styles.centerValueRow}>
                <span className={styles.mainScore}>{centerMain}</span>
                {centerMain !== "—" ? <span className={styles.mainScoreSuffix}>点</span> : null}
              </div>
            </div>
          </div>
        </div>
        <div className={styles.metricCardFooter}>
          {footer}
          {trendNote !== undefined && trendNote !== null ? <div>{trendNote}</div> : null}
        </div>
      </div>
    );
  };

  const cardTitleNode = (
    <div className={styles.cardHead}>
      <div className={styles.cardHeadRow}>
        <span className={styles.cardHeadTitle}>施設スタッフ調査</span>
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
            options={MOCK_SURVEY_PERIODS.map((p) => ({ label: p.labelJa, value: p.id }))}
            value={selectedPeriodIds}
            onChange={(ids) => {
              if (ids.length === 0) {
                setSelectedPeriodIds([DEFAULT_PERIOD_ID]);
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

  if (staffTable == null) {
    return null;
  }

  const staffTableForInsight = staffInsightSourceTable ?? staffTable;

  return (
    <Card
      className={`DivisionStaffKpiCards ${styles.outerCard}`}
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
      {staffEvalBadges.length > 0 ? (
        <div className={styles.summaryBadgeStrip}>
          {staffEvalBadges.map((b) => (
            <DivisionHlSummaryBadge key={b.key} tone={b.tone}>
              {b.messageJa}
            </DivisionHlSummaryBadge>
          ))}
        </div>
      ) : null}
      <div className={styles.grid}>{themeSummaries.map((t) => renderThemeCard(t))}</div>
      <DivisionStaffAreaInsightPanel
        staffTable={staffTableForInsight}
        staffTablePrevious={staffTablePrevious}
        areas={facilityRoster27.areas}
        thresholds={thresholds}
        staffInsightScopedRosterArea={staffInsightScopedRosterArea}
        staffInsightAnonymousEmployees={staffInsightAnonymousEmployees}
        onDivisionAreaNameNavigateToMgrTab={onDivisionAreaNameNavigateToMgrTab}
      />
    </Card>
  );
}

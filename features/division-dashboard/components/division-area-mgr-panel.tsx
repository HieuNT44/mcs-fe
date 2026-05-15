"use client";

import { BarChartOutlined, WarningFilled } from "@ant-design/icons";
import type { RadarConfig } from "@ant-design/plots";
import { Radar } from "@ant-design/plots";
import { Empty, Select } from "antd";
import { useMemo, useState } from "react";

import {
  buildHlAreaMgrQuestionCompareChartData,
  type HlAreaMgrQuestionCompareDatum,
} from "@/features/hl-surveys/lib/hl-area-mgr-question-compare";
import { buildHlAreaMgrHomeManagerStatusRows } from "@/features/hl-surveys/lib/hl-area-mgr-home-manager-status-rows";
import type { FacilityRoster27Facility } from "@/features/facilities";
import { facilityRoster27 } from "@/features/facilities";
import {
  filterHlSurveyRowsToSingleRosterFacility,
  listHlSurveyRowsForRosterArea,
  listHlSurveyRowsForRosterFacility,
  type HlAreaPerformanceTableRow,
} from "@/features/hl-surveys/lib/hl-area-performance-table";
import {
  buildHlAreaQ10IssueRanking,
  sumHlQ10TagSelections,
  type HlAreaQ10IssueRankItem,
} from "@/features/hl-surveys/lib/hl-area-q10-issue-ranking";
import {
  classifyHlLikertAverageHigherBetter,
  classifyHlLowMotivationWarningBand,
  type HlOverviewBand,
} from "@/features/hl-surveys/lib/hl-manager-overview-bands";
import { computeHlManagerOverviewMetrics } from "@/features/hl-surveys/lib/hl-manager-overview-metrics";
import {
  computeHlSurveyQuestionAverages,
  formatHlSurveyAverageCell,
} from "@/features/hl-surveys/lib/hl-survey-column-averages";
import {
  computeStaffFacilityThemeSummaries,
  pickWorstStaffFacilityThemeSummariesInBadBand,
  type StaffFacilityThemeBand,
  type StaffFacilityThemeSummary,
} from "@/features/hl-surveys/lib/staff-facility-theme-groups";
import { useSurveyIndicatorThresholdsStore } from "@/features/hl-surveys/stores/survey-indicator-thresholds-store";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import { DivisionAreaMgrHomeManagerStatusTable } from "./division-area-mgr-home-manager-status-table";
import { DivisionAreaMgrIndicatorTrendSection } from "./division-area-mgr-indicator-trend-section";
import styles from "./division-area-mgr-panel.module.scss";
import issueSplitStyles from "./division-company-issues-split-panel.module.scss";

const COMPANY_SERIES_JA = "全社平均";

const WARNING_ICON_RED = "#FF4D4F";

/** Short labels aligned with staff summary UI (6 themes). */
const STAFF_THEME_SHORT_JA: Readonly<Record<string, string>> = {
  peers: "同僚",
  supervisor: "上司",
  culture: "組織文化",
  growth: "成長",
  motivation: "モチベ",
  mental_health: "メンタル",
};

function formatLikertAvg(value: number | null, decimals: number): string {
  if (value === null || Number.isNaN(value)) {
    return "—";
  }
  const factor = 10 ** decimals;
  return (Math.round(value * factor) / factor).toFixed(decimals);
}

function barPctOfHlQ10Total(count: number, totalSelections: number): number {
  if (totalSelections <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((count / totalSelections) * 100));
}

function barPctFromStaffAverages(avg: number, minAvg: number, maxAvg: number): number {
  if (minAvg === maxAvg) {
    return 100;
  }
  const raw = ((maxAvg - avg) / (maxAvg - minAvg)) * 100;
  return Math.min(100, Math.max(0, Math.round(raw)));
}

function AreaCompanyValueRow({
  areaText,
  companyNumeric,
  companyDecimals,
  variant,
}: {
  areaText: string;
  companyNumeric: number | null;
  companyDecimals: number;
  variant: "kpi" | "mini";
}) {
  const root = variant === "kpi" ? styles.kpiChipValue : styles.miniStatValue;
  const areaClass = variant === "kpi" ? styles.kpiChipArea : styles.miniStatArea;
  const sepClass = variant === "kpi" ? styles.kpiChipSep : styles.miniStatSep;
  const companyClass = variant === "kpi" ? styles.kpiChipCompany : styles.miniStatCompany;
  return (
    <span className={root}>
      <span className={areaClass}>{areaText}</span>
      <span className={sepClass}> / </span>
      <span className={companyClass}>{formatLikertAvg(companyNumeric, companyDecimals)}</span>
    </span>
  );
}

type HlAreaIssueRankRow = HlAreaQ10IssueRankItem & { barPct: number };

type StaffAreaIssueRankRow = {
  key: string;
  rank: number;
  labelJa: string;
  avgText: string;
  barPct: number;
};

function hlBandSurfaceClass(band: HlOverviewBand): string {
  switch (band) {
    case "good":
      return styles.kpiChipGood;
    case "normal":
      return styles.kpiChipNormal;
    case "bad":
      return styles.kpiChipBad;
    default:
      return styles.kpiChipNeutral;
  }
}

function staffBandSurfaceClass(band: StaffFacilityThemeBand): string {
  switch (band) {
    case "good":
      return styles.miniStatGood;
    case "normal":
      return styles.miniStatNormal;
    case "bad":
      return styles.miniStatBad;
    default:
      return styles.miniStatEmpty;
  }
}

export type DivisionAreaMgrPanelProps = {
  hlTable: HlSurveyLoadedTable;
  areaRows: readonly HlAreaPerformanceTableRow[];
  /** Facility staff survey; optional — HL-only flows still work when null. */
  staffTable?: HlSurveyLoadedTable | null;
  /** Switches parent dashboard to the solutions / countermeasures tab (optional). */
  onOpenIndividualResponses?: () => void;
  /** National HL table for 全社 chips and radar baseline (defaults to `hlTable`). */
  benchmarkHlTable?: HlSurveyLoadedTable | null;
  benchmarkStaffTable?: HlSurveyLoadedTable | null;
  /** All division area rows for company denominators (homes / alerts per area mean). */
  benchmarkHlAreaRows?: readonly HlAreaPerformanceTableRow[] | null;
  /**
   * Full-company dashboard: when the user follows an エリア名 link from the summary tab,
   * the parent remounts this panel with a new `key` and passes the target area name here once.
   */
  initialAreaNameFromSummaryLink?: string | null;
};

export function DivisionAreaMgrPanel({
  hlTable,
  areaRows,
  staffTable = null,
  onOpenIndividualResponses,
  benchmarkHlTable = null,
  benchmarkStaffTable = null,
  benchmarkHlAreaRows = null,
  initialAreaNameFromSummaryLink = null,
}: DivisionAreaMgrPanelProps) {
  const thresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);
  const singleAreaMode = areaRows.length === 1;
  const options = useMemo(
    () => areaRows.map((r) => ({ label: r.areaNameJa, value: r.areaNameJa })),
    [areaRows],
  );

  const validAreaNames = useMemo(() => new Set(areaRows.map((r) => r.areaNameJa)), [areaRows]);
  const [pickedAreaName, setPickedAreaName] = useState<string | null>(() => {
    const raw = initialAreaNameFromSummaryLink?.trim();
    if (raw === undefined || raw === null || raw === "") {
      return null;
    }
    return validAreaNames.has(raw) ? raw : null;
  });

  const selectedAreaName = useMemo(() => {
    if (areaRows.length === 0) {
      return "";
    }
    if (pickedAreaName !== null && validAreaNames.has(pickedAreaName)) {
      return pickedAreaName;
    }
    return areaRows[0]?.areaNameJa ?? "";
  }, [areaRows, pickedAreaName, validAreaNames]);

  const selectedRow = useMemo(
    () => areaRows.find((r) => r.areaNameJa === selectedAreaName) ?? null,
    [areaRows, selectedAreaName],
  );

  const facilities = useMemo(() => selectedRow?.rosterArea.facilities ?? [], [selectedRow]);

  const useFacilityInsightScope = singleAreaMode && facilities.length > 0;
  const [facilityOrdinalByAreaName, setFacilityOrdinalByAreaName] = useState<Record<string, number>>(
    () => ({}),
  );

  const facilityOrdinal = useMemo(() => {
    if (facilities.length === 0) {
      return 0;
    }
    const raw = facilityOrdinalByAreaName[selectedAreaName];
    const base = raw ?? 0;
    return Math.min(Math.max(0, base), facilities.length - 1);
  }, [facilities.length, facilityOrdinalByAreaName, selectedAreaName]);

  const setFacilityOrdinal = (next: number) => {
    setFacilityOrdinalByAreaName((prev) => ({
      ...prev,
      [selectedAreaName]: next,
    }));
  };

  const pickedFacility = useMemo((): FacilityRoster27Facility | null => {
    if (!useFacilityInsightScope || facilities.length === 0) {
      return null;
    }
    const idx = Math.min(facilityOrdinal, facilities.length - 1);
    return facilities[idx] ?? null;
  }, [useFacilityInsightScope, facilities, facilityOrdinal]);

  const hlRowSubset = useMemo(() => {
    if (selectedRow === null) {
      return [];
    }
    if (useFacilityInsightScope && pickedFacility !== null) {
      return listHlSurveyRowsForRosterFacility(
        hlTable.rows,
        hlTable.columnKeys,
        selectedRow.rosterArea,
        pickedFacility,
        facilityRoster27.areas,
      );
    }
    return listHlSurveyRowsForRosterArea(
      hlTable.rows,
      hlTable.columnKeys,
      selectedRow.rosterArea,
      facilityRoster27.areas,
    );
  }, [hlTable, selectedRow, useFacilityInsightScope, pickedFacility]);

  const hlScopedMetrics = useMemo(() => {
    if (hlRowSubset.length === 0) {
      return null;
    }
    return computeHlManagerOverviewMetrics(hlRowSubset, hlTable.columnKeys, hlTable.columnTitles);
  }, [hlRowSubset, hlTable]);

  const motivationAvgEffective = useMemo((): number | null => {
    if (useFacilityInsightScope) {
      return hlScopedMetrics?.companyMotivationAvg ?? null;
    }
    return selectedRow?.motivationAvg ?? null;
  }, [useFacilityInsightScope, hlScopedMetrics, selectedRow]);

  const homeCount = useFacilityInsightScope
    ? 1
    : selectedRow?.rosterArea.facilityCountParsed ?? selectedRow?.rosterArea.facilities.length ?? 0;
  const motivationText =
    motivationAvgEffective === null || Number.isNaN(motivationAvgEffective)
      ? "—"
      : (Math.round(motivationAvgEffective * 100) / 100).toFixed(2);
  const alertCount = useFacilityInsightScope
    ? (hlScopedMetrics?.warningMotivationLe2Count ?? 0)
    : (selectedRow?.alertCount ?? 0);

  const hlMotivationBand = useMemo(
    () => classifyHlLikertAverageHigherBetter(motivationAvgEffective, thresholds.hlManagerLikert),
    [motivationAvgEffective, thresholds.hlManagerLikert],
  );

  const hlWarnBand = useMemo((): HlOverviewBand => {
    if (useFacilityInsightScope) {
      if (hlScopedMetrics === null) {
        return "empty";
      }
      return classifyHlLowMotivationWarningBand(
        hlScopedMetrics.warningMotivationLe2Count,
        hlScopedMetrics.validMotivationResponseCount,
        thresholds.hlLowMotivationWarning,
      );
    }
    if (selectedRow === null) {
      return "empty";
    }
    return classifyHlLowMotivationWarningBand(
      selectedRow.alertCount,
      selectedRow.headcount,
      thresholds.hlLowMotivationWarning,
    );
  }, [useFacilityInsightScope, hlScopedMetrics, selectedRow, thresholds.hlLowMotivationWarning]);

  const scopeLabelJa = useFacilityInsightScope ? "この施設" : "このエリア";
  const scopeTraitLabelJa = useFacilityInsightScope ? "施設特性" : "エリア特性";
  const scopeIssuesCardTitleJa = useFacilityInsightScope
    ? "施設の課題（HL・施設スタッフ）"
    : "エリアの課題（HL・施設スタッフ）";

  const facilitySelectOptions = useMemo(
    () =>
      facilities.map((f, i) => ({
        value: i,
        label: f.facilityName,
      })),
    [facilities],
  );

  const companyHlSource = benchmarkHlTable ?? hlTable;

  const companyHlOverview = useMemo(
    () =>
      computeHlManagerOverviewMetrics(
        [...companyHlSource.rows],
        companyHlSource.columnKeys,
        companyHlSource.columnTitles,
      ),
    [companyHlSource],
  );

  const homesAndAlertBasis = benchmarkHlAreaRows ?? areaRows;

  /** Mean facility count per roster area among areas in the benchmark set. */
  const companyAvgHomesPerArea = useMemo((): number | null => {
    if (homesAndAlertBasis.length === 0) {
      return null;
    }
    let sum = 0;
    for (const r of homesAndAlertBasis) {
      sum += r.rosterArea.facilityCountParsed ?? r.rosterArea.facilities.length;
    }
    return sum / homesAndAlertBasis.length;
  }, [homesAndAlertBasis]);

  /** Mean HL low-motivation alert count per area (same basis as homes). */
  const companyAvgAlertsPerArea = useMemo((): number | null => {
    if (homesAndAlertBasis.length === 0) {
      return null;
    }
    const sum = homesAndAlertBasis.reduce((acc, r) => acc + r.alertCount, 0);
    return sum / homesAndAlertBasis.length;
  }, [homesAndAlertBasis]);

  const companyStaffSource = benchmarkStaffTable ?? staffTable;

  const companyStaffThemeSummaries = useMemo((): StaffFacilityThemeSummary[] => {
    if (companyStaffSource === null || companyStaffSource.rows.length === 0) {
      return [];
    }
    const averages = computeHlSurveyQuestionAverages(
      [...companyStaffSource.rows],
      companyStaffSource.columnKeys,
      companyStaffSource.columnTitles,
      "facility_staff",
    );
    return computeStaffFacilityThemeSummaries(
      averages,
      companyStaffSource.columnKeys.length,
      thresholds.staffThemeLikert,
    );
  }, [companyStaffSource, thresholds.staffThemeLikert]);

  const companyStaffThemeAvgByKey = useMemo(() => {
    const m = new Map<string, number | null>();
    for (const s of companyStaffThemeSummaries) {
      m.set(s.key, s.average);
    }
    return m;
  }, [companyStaffThemeSummaries]);

  const companyAlertsRounded = useMemo((): number | null => {
    if (companyAvgAlertsPerArea === null || Number.isNaN(companyAvgAlertsPerArea)) {
      return null;
    }
    return Math.round(companyAvgAlertsPerArea * 10) / 10;
  }, [companyAvgAlertsPerArea]);

  const staffRowsScoped = useMemo(() => {
    if (staffTable === null || selectedRow === null) {
      return [];
    }
    const areaRowsStaff = listHlSurveyRowsForRosterArea(
      staffTable.rows,
      staffTable.columnKeys,
      selectedRow.rosterArea,
      facilityRoster27.areas,
    );
    if (useFacilityInsightScope && pickedFacility !== null) {
      return filterHlSurveyRowsToSingleRosterFacility(areaRowsStaff, staffTable.columnKeys, pickedFacility);
    }
    return areaRowsStaff;
  }, [staffTable, selectedRow, useFacilityInsightScope, pickedFacility]);

  const staffThemeSummaries = useMemo((): StaffFacilityThemeSummary[] => {
    if (staffTable === null || staffRowsScoped.length === 0) {
      return [];
    }
    const averages = computeHlSurveyQuestionAverages(
      staffRowsScoped,
      staffTable.columnKeys,
      staffTable.columnTitles,
      "facility_staff",
    );
    return computeStaffFacilityThemeSummaries(
      averages,
      staffTable.columnKeys.length,
      thresholds.staffThemeLikert,
    );
  }, [staffRowsScoped, staffTable, thresholds.staffThemeLikert]);

  const areaRadarLegendLabel = useMemo(() => {
    if (selectedRow === null) {
      return "";
    }
    if (useFacilityInsightScope && pickedFacility !== null) {
      return `${pickedFacility.facilityName}平均`;
    }
    return `${selectedRow.areaNameJa}平均`;
  }, [selectedRow, useFacilityInsightScope, pickedFacility]);

  const chartData = useMemo((): HlAreaMgrQuestionCompareDatum[] => {
    if (selectedRow === null) {
      return [];
    }
    const fullHl = benchmarkHlTable ?? hlTable;
    return buildHlAreaMgrQuestionCompareChartData(
      [...fullHl.rows],
      hlRowSubset,
      fullHl.columnKeys,
      fullHl.columnTitles,
      areaRadarLegendLabel,
      COMPANY_SERIES_JA,
    );
  }, [benchmarkHlTable, hlTable, hlRowSubset, areaRadarLegendLabel, selectedRow]);

  const hlQ10AreaSubset = hlRowSubset;

  const hlAreaIssueRows = useMemo((): HlAreaIssueRankRow[] => {
    const items = buildHlAreaQ10IssueRanking(
      hlQ10AreaSubset,
      hlTable.columnKeys,
      hlTable.columnTitles,
      5,
    );
    const totalSelections = sumHlQ10TagSelections(
      hlQ10AreaSubset,
      hlTable.columnKeys,
      hlTable.columnTitles,
    );
    return items.map((i) => ({
      ...i,
      barPct: barPctOfHlQ10Total(i.count, totalSelections),
    }));
  }, [hlQ10AreaSubset, hlTable.columnKeys, hlTable.columnTitles]);

  const staffAreaIssueRows = useMemo((): StaffAreaIssueRankRow[] => {
    if (staffThemeSummaries.length === 0) {
      return [];
    }
    const worst = pickWorstStaffFacilityThemeSummariesInBadBand(staffThemeSummaries, 5);
    const scored = worst.flatMap((s: StaffFacilityThemeSummary) => {
      const avg = s.average;
      if (avg === null || Number.isNaN(avg)) {
        return [];
      }
      return [{ s, avg }];
    });
    if (scored.length === 0) {
      return [];
    }
    const minAvg = Math.min(...scored.map((x) => x.avg));
    const maxAvg = Math.max(...scored.map((x) => x.avg));
    return scored.map((x, i) => ({
      key: x.s.key,
      rank: i + 1,
      labelJa: x.s.labelJa,
      avgText: `${formatHlSurveyAverageCell(x.avg)}/5`,
      barPct: barPctFromStaffAverages(x.avg, minAvg, maxAvg),
    }));
  }, [staffThemeSummaries]);

  const staffAreaIssuesEmptyWhenNoRows = useMemo(() => {
    if (staffTable === null || staffRowsScoped.length === 0) {
      return "";
    }
    const hasAnyThemeAvg = staffThemeSummaries.some(
      (s) => s.average !== null && !Number.isNaN(s.average),
    );
    const hasBadTheme = staffThemeSummaries.some((s) => s.band === "bad");
    if (!hasAnyThemeAvg) {
      return `${scopeLabelJa}でテーマ平均をランキングできません。`;
    }
    if (!hasBadTheme) {
      return `${scopeLabelJa}で要改善（テーマ平均が設定閾値未満）のテーマはありません。`;
    }
    return `${scopeLabelJa}でテーマ平均をランキングできません。`;
  }, [staffTable, staffRowsScoped.length, staffThemeSummaries, scopeLabelJa]);

  const homeManagerStatusRows = useMemo(() => {
    return buildHlAreaMgrHomeManagerStatusRows(
      hlQ10AreaSubset,
      hlTable.columnKeys,
      hlTable.columnTitles,
    );
  }, [hlQ10AreaSubset, hlTable.columnKeys, hlTable.columnTitles]);

  // Radar: follow Ant Design Charts grid demo (polar + colorField + axis grid).
  // https://ant-design-charts.antgroup.com/examples/statistics/radar/#grid
  const radarConfig: RadarConfig = useMemo(
    () => ({
      data: chartData,
      xField: "question",
      yField: "mean",
      colorField: "series",
      coordinateType: "polar",
      autoFit: true,
      height: 380,
      animate: false,
      scale: {
        x: { padding: 0.5, align: 0 },
        y: { domainMin: 0, domainMax: 5, tickCount: 6, nice: false },
        color: {
          domain: [areaRadarLegendLabel, COMPANY_SERIES_JA],
          range: ["#4285F4", "#9E9E9E"],
        },
      },
      axis: {
        x: {
          grid: true,
          gridLineWidth: 1,
          tick: false,
          gridLineDash: [0, 0],
          line: false,
          title: false,
        },
        y: {
          zIndex: 1,
          title: false,
          gridConnect: "line",
          gridLineWidth: 1,
          gridLineDash: [0, 0],
          tickCount: 6,
          labelFill: "#8C8C8C",
        },
      },
      area: {
        style: {
          fillOpacity: 0.35,
        },
      },
      style: {
        lineWidth: 2,
      },
      legend: {
        color: {
          position: "bottom",
          layout: { justifyContent: "center" },
          itemMarker: "square",
          itemMarkerSize: 18,
          itemLabelFontSize: 15,
          itemLabelFontWeight: "600",
          itemLabelFill: "#111827",
          itemSpacing: [14, 10, 10],
        },
      },
      tooltip: {
        title: (d: HlAreaMgrQuestionCompareDatum) => d.question,
        // Series colors match the legend; show score only.
        items: [{ field: "meanLabel", name: "" }],
      },
    }),
    [chartData, areaRadarLegendLabel],
  );

  if (areaRows.length === 0) {
    return null;
  }

  return (
    <div className={`DivisionAreaMgrPanel ${styles.panel}`}>
      <div className={styles.topCard}>
        <div className={styles.topCardHead}>
          <div className={styles.left}>
            <span className={styles.fieldLabel}>
              {singleAreaMode ? "管轄エリア" : "管轄エリアを選択してください"}
            </span>
            {singleAreaMode ? (
              <span className={styles.areaSingleName}>{selectedAreaName}</span>
            ) : (
              <Select
                aria-label="管轄エリア"
                className={styles.areaSelect}
                options={options}
                value={selectedAreaName !== "" ? selectedAreaName : undefined}
                onChange={(v) => {
                  setPickedAreaName(String(v));
                }}
                optionFilterProp="label"
                showSearch
                filterOption={(input, option) =>
                  String(option?.label ?? "")
                    .toLowerCase()
                    .includes(input.toLowerCase())
                }
              />
            )}
          </div>
          {useFacilityInsightScope ? (
            <div className={styles.topCardHeadRight}>
              <span className={styles.fieldLabel}>対象施設</span>
              <Select
                aria-label="対象施設"
                className={styles.areaSelect}
                options={facilitySelectOptions}
                value={facilityOrdinal}
                onChange={(v) => {
                  setFacilityOrdinal(typeof v === "number" ? v : Number(v));
                }}
                optionFilterProp="label"
                showSearch
                filterOption={(input, option) =>
                  String(option?.label ?? "")
                    .toLowerCase()
                    .includes(input.toLowerCase())
                }
              />
            </div>
          ) : null}
        </div>

        {selectedRow !== null ? (
          <div className={styles.detailSplit}>
            <div className={styles.detailColumn}>
              <div className={styles.detailColumnTitle}>HLアンケート（{scopeLabelJa}）</div>
              <div className={styles.kpiChipGrid} role="list">
                <div className={`${styles.kpiChip} ${styles.kpiChipNeutral}`} role="listitem">
                  <span className={styles.kpiChipLabel}>
                    {useFacilityInsightScope ? "対象拠点" : "所属ホーム数"}
                  </span>
                  <AreaCompanyValueRow
                    variant="kpi"
                    areaText={String(homeCount)}
                    companyNumeric={companyAvgHomesPerArea}
                    companyDecimals={1}
                  />
                </div>
                <div
                  className={`${styles.kpiChip} ${hlBandSurfaceClass(hlMotivationBand)}`}
                  role="listitem"
                >
                  <span className={styles.kpiChipLabel}>HL意欲平均（Q11）</span>
                  <AreaCompanyValueRow
                    variant="kpi"
                    areaText={motivationText}
                    companyNumeric={companyHlOverview.companyMotivationAvg}
                    companyDecimals={2}
                  />
                </div>
                <div className={`${styles.kpiChip} ${hlBandSurfaceClass(hlWarnBand)}`} role="listitem">
                  <span className={styles.kpiChipLabel}>HL要注意（意欲≤2）</span>
                  <AreaCompanyValueRow
                    variant="kpi"
                    areaText={String(alertCount)}
                    companyNumeric={companyAlertsRounded}
                    companyDecimals={1}
                  />
                </div>
              </div>
            </div>
            <div className={styles.detailColumn}>
              <div className={styles.detailColumnTitle}>施設スタッフアンケート（{scopeLabelJa}）</div>
              {staffTable === null ? (
                <p className={styles.detailEmpty}>スタッフ調査のデータが読み込めません。</p>
              ) : staffRowsScoped.length === 0 ? (
                <p className={styles.detailEmpty}>{scopeLabelJa}に該当するスタッフ回答がありません。</p>
              ) : (
                <div className={styles.miniGrid} role="list">
                  {staffThemeSummaries.map((t) => (
                    <div
                      key={t.key}
                      className={`${styles.miniStat} ${staffBandSurfaceClass(t.band)}`}
                      role="listitem"
                    >
                      <span className={styles.miniStatLabel}>{STAFF_THEME_SHORT_JA[t.key] ?? t.labelJa}</span>
                      <AreaCompanyValueRow
                        variant="mini"
                        areaText={formatLikertAvg(t.average, 2)}
                        companyNumeric={companyStaffThemeAvgByKey.get(t.key) ?? null}
                        companyDecimals={2}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.bottomRow}>
        <section className={styles.radarCard} aria-labelledby="area-mgr-radar-heading">
          <div className={styles.cardHead}>
            <span className={styles.radarIcon} aria-hidden>
              <BarChartOutlined />
            </span>
            <h2 id="area-mgr-radar-heading" className={styles.cardTitle}>
              全社平均とのスコア比較（{scopeTraitLabelJa}）
            </h2>
          </div>
          <div className={styles.radarPlot}>
            {chartData.length > 0 ? <Radar {...radarConfig} /> : null}
          </div>
        </section>

        <section className={styles.issuesCard} aria-labelledby="area-mgr-issues-card-heading">
          <div className={styles.cardHead}>
            <span className={styles.issuesIcon} aria-hidden>
              <WarningFilled />
            </span>
            <h2 id="area-mgr-issues-card-heading" className={styles.cardTitle}>
              {scopeIssuesCardTitleJa}
            </h2>
          </div>
          <div className={`${styles.issuesCardSplit} ${issueSplitStyles.split}`}>
            <div className={issueSplitStyles.panel}>
              <div className={issueSplitStyles.rankingHead}>
                <WarningFilled
                  className={issueSplitStyles.rankingHeadIcon}
                  style={{ color: WARNING_ICON_RED }}
                  aria-hidden
                />
                <span id="area-mgr-hl-issues-heading" className={issueSplitStyles.rankingHeadTitle}>
                  ホーム長に関する課題
                </span>
              </div>
              {selectedRow === null ? (
                <Empty description="エリアを選択してください。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : hlAreaIssueRows.length === 0 ? (
                <Empty
                  description={`${scopeLabelJa}で集計できるQ10の回答がありません。`}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              ) : (
                <ul className={issueSplitStyles.rankList} aria-labelledby="area-mgr-hl-issues-heading">
                  {hlAreaIssueRows.map((row) => (
                    <li key={`hl-${String(row.rank)}-${row.issueJa}`} className={issueSplitStyles.rankItem}>
                      <div className={issueSplitStyles.rankRow}>
                        <span className={issueSplitStyles.rankLabel}>
                          {String(row.rank)}. {row.issueJa}
                        </span>
                        <span className={issueSplitStyles.rankMeta}>
                          {String(row.count)}件{" "}
                          <span className={issueSplitStyles.rankPct}>({String(row.barPct)}%)</span>
                        </span>
                      </div>
                      <div className={issueSplitStyles.barTrack}>
                        <div className={issueSplitStyles.barFill} style={{ width: `${String(row.barPct)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className={issueSplitStyles.panel}>
              <div className={issueSplitStyles.rankingHead}>
                <WarningFilled
                  className={issueSplitStyles.rankingHeadIcon}
                  style={{ color: WARNING_ICON_RED }}
                  aria-hidden
                />
                <span id="area-mgr-staff-issues-heading" className={issueSplitStyles.rankingHeadTitle}>
                  スタッフに関する課題
                </span>
              </div>
              {staffTable === null ? (
                <Empty description="施設スタッフアンケートのデータがありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : staffRowsScoped.length === 0 ? (
                <Empty
                  description={`${scopeLabelJa}に該当するスタッフ回答がありません。`}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              ) : staffAreaIssueRows.length === 0 ? (
                <Empty
                  description={staffAreaIssuesEmptyWhenNoRows}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              ) : (
                <ul className={issueSplitStyles.rankList} aria-labelledby="area-mgr-staff-issues-heading">
                  {staffAreaIssueRows.map((row) => (
                    <li key={`staff-${row.key}`} className={issueSplitStyles.rankItem}>
                      <div className={issueSplitStyles.rankRow}>
                        <span className={issueSplitStyles.rankLabel}>
                          {String(row.rank)}. {row.labelJa}
                        </span>
                        <span className={issueSplitStyles.rankMeta}>
                          平均 {row.avgText}{" "}
                          <span className={issueSplitStyles.rankPct}>({String(row.barPct)}%)</span>
                        </span>
                      </div>
                      <div className={issueSplitStyles.barTrack}>
                        <div className={issueSplitStyles.barFill} style={{ width: `${String(row.barPct)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>

      {selectedAreaName !== "" ? (
        <DivisionAreaMgrIndicatorTrendSection areaNameJa={selectedAreaName} />
      ) : null}

      {selectedRow !== null ? (
        <DivisionAreaMgrHomeManagerStatusTable
          rows={homeManagerStatusRows}
          thresholds={thresholds}
          onOpenIndividualResponses={onOpenIndividualResponses}
        />
      ) : null}
    </div>
  );
}

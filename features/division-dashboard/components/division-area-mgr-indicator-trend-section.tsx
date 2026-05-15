"use client";

import { BarChartOutlined } from "@ant-design/icons";
import type { ColumnConfig } from "@ant-design/plots";
import { Column } from "@ant-design/plots";
import { Segmented } from "antd";
import { useMemo, useState } from "react";

import styles from "./division-area-mgr-indicator-trend-section.module.scss";

// Grouped columns (side-by-side), same pattern as DivisionHlComparePanel.

const ALL_PERIODS = [
  "2023年11月期",
  "2024年5月期",
  "2024年8月期",
  "2024年11月期",
  "2025年2月期",
] as const;

type PeriodKey = (typeof ALL_PERIODS)[number];

const HL_INDICATORS = ["意欲", "職務適合", "上司支援", "定着意向"] as const;

const STAFF_INDICATORS = ["同僚", "上司", "組織文化", "成長", "モチベ", "メンタル"] as const;

const PERIOD_COUNT_OPTIONS = [2, 3, 4, 5] as const;

type PeriodCount = (typeof PERIOD_COUNT_OPTIONS)[number];

/** One color per slot in ALL_PERIODS (oldest → newest). */
const PERIOD_COLOR_BY_INDEX = ["#2563EB", "#16A34A", "#EA580C", "#7C3AED", "#6B7280"] as const;

export type AreaMgrIndicatorTrendDatum = {
  indicator: string;
  period: string;
  mean: number;
  meanLabel: string;
};

function lastNPeriods(n: PeriodCount): PeriodKey[] {
  return ALL_PERIODS.slice(-n) as PeriodKey[];
}

function buildMockGroupedMeans(
  orderedPeriods: readonly PeriodKey[],
  indicators: readonly string[],
  kind: "hl" | "staff",
): AreaMgrIndicatorTrendDatum[] {
  const out: AreaMgrIndicatorTrendDatum[] = [];
  const kindSalt = kind === "hl" ? 1.02 : 0.97;
  indicators.forEach((indicator, indIdx) => {
    orderedPeriods.forEach((period) => {
      const periodIdx = ALL_PERIODS.indexOf(period);
      const raw = 2.45 + (((periodIdx * 23 + indIdx * 17) % 185) / 100) * kindSalt;
      const mean = Math.round(Math.min(5, Math.max(1, raw)) * 100) / 100;
      out.push({
        indicator,
        period,
        mean,
        meanLabel: mean.toFixed(2),
      });
    });
  });
  return out;
}

function buildGroupedPeriodColumnConfig(
  data: readonly AreaMgrIndicatorTrendDatum[],
  periodDomain: readonly string[],
  periodColors: readonly string[],
): ColumnConfig {
  return {
    data: [...data],
    xField: "indicator",
    yField: "mean",
    seriesField: "period",
    colorField: "period",
    group: true,
    autoFit: true,
    height: 380,
    animate: false,
    scale: {
      x: { paddingInner: 0.22, paddingOuter: 0.06 },
      y: { domain: [0, 5], nice: false },
      color: {
        domain: [...periodDomain],
        range: [...periodColors],
      },
    },
    axis: {
      x: { title: false, labelAutoRotate: false },
      y: { tickCount: 6, title: false, grid: true, gridLineDash: [4, 4], gridStroke: "#E8E8E8" },
    },
    legend: {
      color: {
        position: "bottom",
        layout: { justifyContent: "center" },
        title: false,
      },
    },
    tooltip: {
      title: (d: AreaMgrIndicatorTrendDatum) => d.indicator,
      // Period is in the chart legend; show score only (one row per series / color).
      items: [{ field: "meanLabel", name: "" }],
    },
  };
}

const SEGMENTED_OPTIONS = PERIOD_COUNT_OPTIONS.map((n) => ({
  label: `${String(n)}期`,
  value: n,
}));

type SurveyTrendChartBoxProps = {
  variant: "hl" | "staff";
  headingId: string;
  filterLabelId: string;
};

function SurveyTrendChartBox({ variant, headingId, filterLabelId }: SurveyTrendChartBoxProps) {
  const [periodCount, setPeriodCount] = useState<PeriodCount>(3);

  const orderedPeriods = useMemo(() => lastNPeriods(periodCount), [periodCount]);

  const periodDomain = useMemo(() => orderedPeriods.map(String), [orderedPeriods]);
  const periodColors = useMemo(
    () => orderedPeriods.map((p) => PERIOD_COLOR_BY_INDEX[ALL_PERIODS.indexOf(p)] ?? "#6B7280"),
    [orderedPeriods],
  );

  const indicators = variant === "hl" ? HL_INDICATORS : STAFF_INDICATORS;
  const data = useMemo(
    () => buildMockGroupedMeans(orderedPeriods, [...indicators], variant),
    [orderedPeriods, indicators, variant],
  );

  const columnConfig = useMemo(
    () => buildGroupedPeriodColumnConfig(data, periodDomain, periodColors),
    [data, periodColors, periodDomain],
  );

  const title =
    variant === "hl"
      ? "HLアンケート：主要指標の時間推移（期別）"
      : "施設スタッフアンケート：主要指標の時間推移（期別）";
  const iconClass = variant === "hl" ? styles.titleIconHl : styles.titleIconStaff;

  return (
    <div
      className={`SurveyTrendChartBox ${styles.chartBox}`}
      data-variant={variant}
      aria-labelledby={headingId}
    >
      <div className={styles.headRow}>
        <div className={styles.titleRow}>
          <span className={`${styles.titleIcon} ${iconClass}`} aria-hidden>
            <BarChartOutlined />
          </span>
          <h2 id={headingId} className={styles.title}>
            {title}
          </h2>
        </div>
        <div className={styles.filterWrap}>
          <span className={styles.filterLabel} id={filterLabelId}>
            表示期数
          </span>
          <Segmented<PeriodCount>
            className={styles.periodSegmented}
            aria-labelledby={filterLabelId}
            options={SEGMENTED_OPTIONS}
            value={periodCount}
            onChange={(v) => {
              setPeriodCount(v as PeriodCount);
            }}
          />
        </div>
      </div>

      <div className={styles.chartPlot}>{data.length > 0 ? <Column {...columnConfig} /> : null}</div>
    </div>
  );
}

export type DivisionAreaMgrIndicatorTrendSectionProps = {
  /** Reserved for future real series labels (mock charts ignore). */
  areaNameJa: string;
};

export function DivisionAreaMgrIndicatorTrendSection({ areaNameJa }: DivisionAreaMgrIndicatorTrendSectionProps) {
  return (
    <div
      className={`DivisionAreaMgrIndicatorTrendSection ${styles.wrap}`}
      aria-label={`${areaNameJa}：HL／施設スタッフの主要指標の期別推移`}
    >
      <SurveyTrendChartBox variant="hl" headingId="area-mgr-hl-trend-title" filterLabelId="area-mgr-hl-trend-periods" />
      <SurveyTrendChartBox
        variant="staff"
        headingId="area-mgr-staff-trend-title"
        filterLabelId="area-mgr-staff-trend-periods"
      />
    </div>
  );
}

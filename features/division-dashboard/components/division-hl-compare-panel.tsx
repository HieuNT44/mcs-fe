"use client";

import type { ColumnConfig } from "@ant-design/plots";
import { Column } from "@ant-design/plots";
import { Empty, Select } from "antd";
import type { DefaultOptionType } from "antd/es/select";
import { useMemo, useState } from "react";

import type { HlAreaPerformanceTableRow } from "@/features/hl-surveys/lib/hl-area-performance-table";
import {
  buildHlCompareChartDataForSelection,
  type HlCompareChartDatum,
  type HlCompareSelectionValue,
  isHlCompareSelectionValue,
  resolveHlCompareRegionContext,
} from "@/features/hl-surveys/lib/hl-custom-compare-series";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./division-hl-compare-panel.module.scss";

const SLOT_COUNT = 4 as const;

const SLOT_SWATCH_COLORS = ["#2563EB", "#16A34A", "#EA580C", "#6B7280"] as const;

const COMPANY_GROUP_LABEL = "会社";

const REGION_GROUP_LABEL = "エリア";

const OPTION_COMPANY_AVG: HlCompareSelectionValue = "company:avg";

const OPTION_COMPANY_TOP: HlCompareSelectionValue = "company:top_region";

const OPTION_COMPANY_BOTTOM: HlCompareSelectionValue = "company:bottom_region";

const OPTION_COMPANY_TOP_10PCT: HlCompareSelectionValue = "company:top_10pct_regions";

export type DivisionHlComparePanelProps = {
  hlTable: HlSurveyLoadedTable;
  /** National staff survey: second chart reuses the same four selections (会社／エリア). */
  staffSurveyTable?: HlSurveyLoadedTable | null;
  /** Full area rows for national benchmarks (top / bottom / 10%). */
  areaRows: readonly HlAreaPerformanceTableRow[];
  /** When set, only these areas appear under the エリア group in each slot. */
  restrictRegionNamesJa?: readonly string[];
};

function areaSelectionValue(areaNameJa: string): HlCompareSelectionValue {
  return `area:${areaNameJa}`;
}

function buildGroupedOptions(
  areaRowsAll: readonly HlAreaPerformanceTableRow[],
  excludeValues: ReadonlySet<HlCompareSelectionValue>,
  restrictRegionNamesJa?: readonly string[],
): DefaultOptionType[] {
  const allow =
    restrictRegionNamesJa !== undefined && restrictRegionNamesJa.length > 0
      ? new Set(restrictRegionNamesJa)
      : null;
  const areaRows =
    allow !== null ? areaRowsAll.filter((r) => allow.has(r.areaNameJa)) : [...areaRowsAll];
  const companyChildren: DefaultOptionType[] = [
    { label: "設問平均（全社）", value: OPTION_COMPANY_AVG },
  ];
  if (areaRows.length > 0) {
    companyChildren.push(
      { label: "全社内で最も高いエリア", value: OPTION_COMPANY_TOP },
      { label: "全社内で最も低いエリア", value: OPTION_COMPANY_BOTTOM },
      { label: "全社内で上位10%のエリア（合算）", value: OPTION_COMPANY_TOP_10PCT },
    );
  }
  const regionChildren: DefaultOptionType[] = areaRows.map((r) => ({
    label: r.areaNameJa,
    value: areaSelectionValue(r.areaNameJa),
    disabled: excludeValues.has(areaSelectionValue(r.areaNameJa)),
  }));
  const out: DefaultOptionType[] = [
    { label: COMPANY_GROUP_LABEL, options: companyChildren.map((o) => ({ ...o, disabled: excludeValues.has(o.value as HlCompareSelectionValue) })) },
    { label: REGION_GROUP_LABEL, options: regionChildren },
  ];
  return out;
}

function buildCompareColumnConfig(
  columnChartData: HlCompareChartDatum[],
  seriesLabels: string[],
  seriesColors: string[],
): ColumnConfig {
  return {
    data: columnChartData,
    xField: "question",
    yField: "mean",
    seriesField: "series",
    colorField: "series",
    group: true,
    autoFit: true,
    height: 400,
    animate: false,
    scale: {
      y: { domain: [0, 5], nice: false },
      color: {
        domain: seriesLabels,
        range: seriesColors,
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
      title: (d: HlCompareChartDatum) => d.question,
      items: [
        { field: "series", name: "系列" },
        { field: "meanLabel", name: "平均" },
      ],
    },
  };
}

export function DivisionHlComparePanel({
  hlTable,
  staffSurveyTable = null,
  areaRows,
  restrictRegionNamesJa,
}: DivisionHlComparePanelProps) {
  const [slots, setSlots] = useState<(HlCompareSelectionValue | null)[]>([
    OPTION_COMPANY_AVG,
    null,
    null,
    null,
  ]);

  const regionCtx = useMemo(() => resolveHlCompareRegionContext(hlTable, areaRows), [hlTable, areaRows]);

  const resolvedHlSeries = useMemo(() => {
    const out: { slotIndex: number; value: HlCompareSelectionValue; labelJa: string; data: HlCompareChartDatum[] }[] =
      [];
    slots.forEach((value, slotIndex) => {
      if (value === null) {
        return;
      }
      const built = buildHlCompareChartDataForSelection(hlTable, areaRows, value, regionCtx);
      out.push({ slotIndex, value, labelJa: built.labelJa, data: built.data });
    });
    return out;
  }, [hlTable, areaRows, slots, regionCtx]);

  const resolvedStaffSeries = useMemo(() => {
    if (staffSurveyTable === null) {
      return [];
    }
    const out: { slotIndex: number; value: HlCompareSelectionValue; labelJa: string; data: HlCompareChartDatum[] }[] =
      [];
    slots.forEach((value, slotIndex) => {
      if (value === null) {
        return;
      }
      const built = buildHlCompareChartDataForSelection(staffSurveyTable, areaRows, value, regionCtx);
      out.push({ slotIndex, value, labelJa: built.labelJa, data: built.data });
    });
    return out;
  }, [staffSurveyTable, areaRows, slots, regionCtx]);

  const hlSeriesLabels = useMemo(
    () => resolvedHlSeries.map((s) => `比較${String(s.slotIndex + 1)}: ${s.labelJa}`),
    [resolvedHlSeries],
  );

  const staffSeriesLabels = useMemo(
    () => resolvedStaffSeries.map((s) => `比較${String(s.slotIndex + 1)}: ${s.labelJa}`),
    [resolvedStaffSeries],
  );

  const hlColumnChartData = useMemo((): HlCompareChartDatum[] => {
    return resolvedHlSeries.flatMap((s) => {
      const legendSeries = `比較${String(s.slotIndex + 1)}: ${s.labelJa}`;
      return s.data.map((row) => ({
        ...row,
        series: legendSeries,
      }));
    });
  }, [resolvedHlSeries]);

  const staffColumnChartData = useMemo((): HlCompareChartDatum[] => {
    return resolvedStaffSeries.flatMap((s) => {
      const legendSeries = `比較${String(s.slotIndex + 1)}: ${s.labelJa}`;
      return s.data.map((row) => ({
        ...row,
        series: legendSeries,
      }));
    });
  }, [resolvedStaffSeries]);

  const hlSeriesColors = useMemo(
    () => resolvedHlSeries.map((s) => SLOT_SWATCH_COLORS[s.slotIndex] ?? "#6B7280"),
    [resolvedHlSeries],
  );

  const staffSeriesColors = useMemo(
    () => resolvedStaffSeries.map((s) => SLOT_SWATCH_COLORS[s.slotIndex] ?? "#6B7280"),
    [resolvedStaffSeries],
  );

  const hlColumnConfig: ColumnConfig = useMemo(
    () => buildCompareColumnConfig(hlColumnChartData, hlSeriesLabels, hlSeriesColors),
    [hlColumnChartData, hlSeriesColors, hlSeriesLabels],
  );

  const staffColumnConfig: ColumnConfig = useMemo(
    () => buildCompareColumnConfig(staffColumnChartData, staffSeriesLabels, staffSeriesColors),
    [staffColumnChartData, staffSeriesColors, staffSeriesLabels],
  );

  const onSlotChange = (slotIndex: number, raw: HlCompareSelectionValue | null) => {
    setSlots((prev) => {
      const next: (HlCompareSelectionValue | null)[] = [...prev];
      next[slotIndex] = raw;
      if (raw !== null) {
        for (let i = 0; i < SLOT_COUNT; i += 1) {
          if (i !== slotIndex && next[i] === raw) {
            next[i] = null;
          }
        }
      }
      return next;
    });
  };

  return (
    <div className={`DivisionHlComparePanel ${styles.panel}`}>
      <p className={styles.intro}>
        比較対象を最大4件まで選べます。ドロップダウンは「会社」と「エリア」に分かれています。下の2つのグラフは同じ選択を用いて、ホーム長アンケート（Homelead）と施設スタッフアンケートの設問別平均を並べて表示します。
      </p>

      <div className={styles.selectorGrid}>
        {slots.map((value, slotIndex) => {
          const exclude = new Set<HlCompareSelectionValue>();
          for (let j = 0; j < SLOT_COUNT; j += 1) {
            if (j !== slotIndex && slots[j] !== null) {
              exclude.add(slots[j] as HlCompareSelectionValue);
            }
          }
          const grouped = buildGroupedOptions(areaRows, exclude, restrictRegionNamesJa);
          const swatch = SLOT_SWATCH_COLORS[slotIndex] ?? "#6B7280";
          return (
            <div key={`slot-${String(slotIndex)}`} className={styles.slotCard}>
              <div className={styles.slotHead}>
                <span className={styles.slotSwatch} style={{ background: swatch }} aria-hidden />
                <span className={styles.slotLabel}>{`比較対象 ${String(slotIndex + 1)}`}</span>
              </div>
              <Select
                aria-label={`比較対象 ${String(slotIndex + 1)}`}
                className={styles.slotSelect}
                allowClear
                placeholder="— 未選択 —"
                options={grouped}
                value={value ?? undefined}
                onChange={(v) => {
                  if (v === undefined || v === null) {
                    onSlotChange(slotIndex, null);
                    return;
                  }
                  const s = String(v);
                  if (!isHlCompareSelectionValue(s)) {
                    return;
                  }
                  onSlotChange(slotIndex, s);
                }}
                optionFilterProp="label"
                showSearch
                popupMatchSelectWidth={false}
                filterOption={(input, option) => {
                  const o = option as { label?: string; options?: { label?: string }[] };
                  if (o.options !== undefined) {
                    return o.options.some((c) =>
                      String(c.label ?? "")
                        .toLowerCase()
                        .includes(input.toLowerCase()),
                    );
                  }
                  return String(o.label ?? "")
                    .toLowerCase()
                    .includes(input.toLowerCase());
                }}
              />
            </div>
          );
        })}
      </div>

      <div className={styles.chartFullWidth}>
        <div className={styles.chartsStack}>
          <section className={styles.chartCard} aria-labelledby="hl-compare-hl-heading">
            <h2 id="hl-compare-hl-heading" className={styles.chartTitle}>
              ホーム長アンケート（Homelead）
            </h2>
            <div className={styles.chartPlot}>
              {hlColumnChartData.length > 0 ? (
                <Column {...hlColumnConfig} />
              ) : (
                <Empty description="比較対象を1件以上選択してください。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </div>
          </section>

          <section className={styles.chartCard} aria-labelledby="hl-compare-staff-heading">
            <h2 id="hl-compare-staff-heading" className={styles.chartTitle}>
              施設スタッフアンケート
            </h2>
            <div className={styles.chartPlot}>
              {staffSurveyTable === null ? (
                <Empty description="施設スタッフアンケートのデータが読み込めません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : staffColumnChartData.length > 0 ? (
                <Column {...staffColumnConfig} />
              ) : (
                <Empty description="比較対象を1件以上選択してください。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

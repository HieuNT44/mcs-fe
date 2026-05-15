"use client";

import type { ColumnConfig } from "@ant-design/plots";
import { Column } from "@ant-design/plots";
import { Empty, Select } from "antd";
import type { DefaultOptionType } from "antd/es/select";
import { useMemo, useState } from "react";

import type { FacilityRoster27Area } from "@/features/facilities";
import type { HlAreaPerformanceTableRow } from "@/features/hl-surveys/lib/hl-area-performance-table";
import {
  buildHlCompareChartDataForSelection,
  encodeHlFacilityCompareSelection,
  type HlCompareChartDatum,
  type HlCompareFacilityScope,
  type HlCompareSelectionValue,
  isHlCompareSelectionValue,
  resolveHlCompareRegionContext,
} from "@/features/hl-surveys/lib/hl-custom-compare-series";
import {
  buildStaffCompareChartDataForSelection,
  resolveStaffCompareRegionContext,
} from "@/features/hl-surveys/lib/staff-custom-compare-series";
import type { StaffAreaThemeTableRow } from "@/features/hl-surveys/lib/staff-area-theme-table";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./area-manager-facility-compare-panel.module.scss";

const SLOT_COUNT = 4 as const;

const SLOT_SWATCH_COLORS = ["#2563EB", "#16A34A", "#EA580C", "#6B7280"] as const;

const COMPANY_GROUP_LABEL = "会社";

const AREA_GROUP_LABEL = "エリア";

const FACILITY_GROUP_LABEL = "施設";

const OPTION_COMPANY_AVG: HlCompareSelectionValue = "company:avg";

const OPTION_COMPANY_TOP: HlCompareSelectionValue = "company:top_region";

const OPTION_COMPANY_BOTTOM: HlCompareSelectionValue = "company:bottom_region";

const OPTION_COMPANY_TOP_10PCT: HlCompareSelectionValue = "company:top_10pct_regions";

function areaAvgSelectionValue(areaNameJa: string): HlCompareSelectionValue {
  return `area:${areaNameJa}`;
}

function isCompanyCompareSelection(value: HlCompareSelectionValue): boolean {
  return (
    value === OPTION_COMPANY_AVG ||
    value === OPTION_COMPANY_TOP ||
    value === OPTION_COMPANY_BOTTOM ||
    value === OPTION_COMPANY_TOP_10PCT
  );
}

function buildAreaFacilityGroupedOptions(
  rosterArea: FacilityRoster27Area,
  excludeValues: ReadonlySet<HlCompareSelectionValue>,
  showCompanyGroup: boolean,
  nationalAreaRowCount: number,
): DefaultOptionType[] {
  const companyChildren: DefaultOptionType[] = [];
  if (showCompanyGroup) {
    companyChildren.push({ label: "設問平均（全社）", value: OPTION_COMPANY_AVG });
    if (nationalAreaRowCount > 0) {
      companyChildren.push(
        { label: "全社内で最も高いエリア", value: OPTION_COMPANY_TOP },
        { label: "全社内で最も低いエリア", value: OPTION_COMPANY_BOTTOM },
        { label: "全社内で上位10%のエリア（合算）", value: OPTION_COMPANY_TOP_10PCT },
      );
    }
  }
  const companyGroup: DefaultOptionType | null =
    showCompanyGroup && companyChildren.length > 0
      ? {
          label: COMPANY_GROUP_LABEL,
          options: companyChildren.map((o) => ({
            ...o,
            disabled: excludeValues.has(o.value as HlCompareSelectionValue),
          })),
        }
      : null;

  const areaAvgValue = areaAvgSelectionValue(rosterArea.areaNameJa);
  const areaChildren: DefaultOptionType[] = [
    {
      label: "エリア平均（このエリア内の全施設）",
      value: areaAvgValue,
      disabled: excludeValues.has(areaAvgValue),
    },
  ];
  const facilityChildren: DefaultOptionType[] = rosterArea.facilities.map((f) => {
    const v = encodeHlFacilityCompareSelection(rosterArea.areaNameJa, f.facilityName);
    return {
      label: f.facilityName,
      value: v,
      disabled: excludeValues.has(v),
    };
  });
  const out: DefaultOptionType[] = [];
  if (companyGroup !== null) {
    out.push(companyGroup);
  }
  out.push({ label: AREA_GROUP_LABEL, options: areaChildren }, { label: FACILITY_GROUP_LABEL, options: facilityChildren });
  return out;
}

function buildNationwideFacilityGroupedOptions(
  allRosterAreas: readonly FacilityRoster27Area[],
  excludeValues: ReadonlySet<HlCompareSelectionValue>,
  showCompanyGroup: boolean,
  nationalAreaRowCount: number,
): DefaultOptionType[] {
  const companyChildren: DefaultOptionType[] = [];
  if (showCompanyGroup) {
    companyChildren.push({ label: "設問平均（全社）", value: OPTION_COMPANY_AVG });
    if (nationalAreaRowCount > 0) {
      companyChildren.push(
        { label: "全社内で最も高いエリア", value: OPTION_COMPANY_TOP },
        { label: "全社内で最も低いエリア", value: OPTION_COMPANY_BOTTOM },
        { label: "全社内で上位10%のエリア（合算）", value: OPTION_COMPANY_TOP_10PCT },
      );
    }
  }
  const companyGroup: DefaultOptionType | null =
    showCompanyGroup && companyChildren.length > 0
      ? {
          label: COMPANY_GROUP_LABEL,
          options: companyChildren.map((o) => ({
            ...o,
            disabled: excludeValues.has(o.value as HlCompareSelectionValue),
          })),
        }
      : null;

  const areaGroups: DefaultOptionType[] = allRosterAreas.map((rosterArea) => {
    const areaAvgValue = areaAvgSelectionValue(rosterArea.areaNameJa);
    const areaChildren: DefaultOptionType[] = [
      {
        label: "エリア平均",
        value: areaAvgValue,
        disabled: excludeValues.has(areaAvgValue),
      },
    ];
    const facilityChildren: DefaultOptionType[] = rosterArea.facilities.map((f) => {
      const v = encodeHlFacilityCompareSelection(rosterArea.areaNameJa, f.facilityName);
      return {
        label: f.facilityName,
        value: v,
        disabled: excludeValues.has(v),
      };
    });
    return {
      label: rosterArea.areaNameJa,
      options: [...areaChildren, ...facilityChildren],
    };
  });

  const out: DefaultOptionType[] = [];
  if (companyGroup !== null) {
    out.push(companyGroup);
  }
  out.push(...areaGroups);
  return out;
}

function useCompareColumnConfig(
  columnChartData: HlCompareChartDatum[],
  seriesLabels: string[],
  seriesColors: string[],
): ColumnConfig {
  return useMemo(
    () => ({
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
    }),
    [columnChartData, seriesColors, seriesLabels],
  );
}

export type AreaManagerFacilityComparePanelProps = {
  hlTable?: HlSurveyLoadedTable | null;
  staffTable: HlSurveyLoadedTable | null;
  /** National HL table for 会社 benchmarks (全社平均・最高／最低エリア・上位10%). */
  benchmarkHlTable?: HlSurveyLoadedTable | null;
  /** National staff table for the same 会社 selections (top/bottom/10% areas follow HL ranking). */
  benchmarkStaffTable?: HlSurveyLoadedTable | null;
  /** All HL area rows from the national table (required for company benchmark ranking). */
  benchmarkHlAreaRows?: readonly HlAreaPerformanceTableRow[];
  /** Staff area rows for staff-theme compare and staff company benchmarks. */
  benchmarkStaffAreaRows?: readonly StaffAreaThemeTableRow[];
  scopedRosterArea: FacilityRoster27Area;
  allRosterAreas: readonly FacilityRoster27Area[];
  /** Single-area row(s) for resolving `area:…` averages (normally one row for this dashboard). */
  areaRows?: readonly HlAreaPerformanceTableRow[];
  /** Overrides default slot 1 (エリア平均). Used by homucho to pre-select their facility. */
  defaultPrimarySelection?: HlCompareSelectionValue | null;
  /** Homucho UX: compare staff survey only (hides HL chart block). */
  hideHlCompareSection?: boolean;
  /** Staff facility compare: 6 theme axes instead of HL Q1–Q9. */
  staffThemeCompare?: boolean;
  /** `all` = pick any roster facility nationwide (homelead). */
  facilityPickerScope?: "area" | "all";
};

export function AreaManagerFacilityComparePanel({
  hlTable = null,
  staffTable,
  benchmarkHlTable = null,
  benchmarkStaffTable = null,
  benchmarkHlAreaRows = [],
  benchmarkStaffAreaRows = [],
  scopedRosterArea,
  allRosterAreas,
  areaRows = [],
  defaultPrimarySelection = null,
  hideHlCompareSection = false,
  staffThemeCompare = false,
  facilityPickerScope = "area",
}: AreaManagerFacilityComparePanelProps) {
  const defaultFirst: HlCompareSelectionValue = areaAvgSelectionValue(scopedRosterArea.areaNameJa);
  const initialSlot0 =
    defaultPrimarySelection !== null && defaultPrimarySelection !== undefined
      ? defaultPrimarySelection
      : defaultFirst;
  const [slots, setSlots] = useState<(HlCompareSelectionValue | null)[]>([
    initialSlot0,
    null,
    null,
    null,
  ]);

  const facilityScope: HlCompareFacilityScope = useMemo(
    () => ({ rosterArea: scopedRosterArea, allRosterAreas }),
    [scopedRosterArea, allRosterAreas],
  );

  const nationalHlTable = benchmarkHlTable ?? hlTable;
  const nationalHlAreaRows =
    benchmarkHlAreaRows.length > 0 ? benchmarkHlAreaRows : areaRows;
  const nationalStaffTable = benchmarkStaffTable ?? staffTable;
  const nationalStaffAreaRows = benchmarkStaffAreaRows;

  const regionCtxNationalHl = useMemo(() => {
    if (nationalHlTable === null) {
      return { top: null, bottom: null, top10pct: [] };
    }
    return resolveHlCompareRegionContext(nationalHlTable, nationalHlAreaRows);
  }, [nationalHlTable, nationalHlAreaRows]);

  const regionCtxScopedHl = useMemo(() => {
    if (hlTable === null) {
      return { top: null, bottom: null, top10pct: [] };
    }
    return resolveHlCompareRegionContext(hlTable, areaRows);
  }, [hlTable, areaRows]);

  const regionCtxNationalStaff = useMemo(
    () => resolveStaffCompareRegionContext(nationalStaffAreaRows),
    [nationalStaffAreaRows],
  );

  const regionCtxScopedStaff = useMemo(
    () => resolveStaffCompareRegionContext(nationalStaffAreaRows.filter((r) => r.rosterArea.areaNameJa === scopedRosterArea.areaNameJa)),
    [nationalStaffAreaRows, scopedRosterArea.areaNameJa],
  );

  const showCompanyGroup =
    staffThemeCompare ? benchmarkStaffTable !== null : benchmarkHlTable !== null;
  const nationalAreaRowCount = staffThemeCompare ? nationalStaffAreaRows.length : nationalHlAreaRows.length;

  const resolvedHlSeries = useMemo(() => {
    if (staffThemeCompare || hlTable === null) {
      return [];
    }
    const out: { slotIndex: number; value: HlCompareSelectionValue; labelJa: string; data: HlCompareChartDatum[] }[] =
      [];
    slots.forEach((value, slotIndex) => {
      if (value === null) {
        return;
      }
      const company = isCompanyCompareSelection(value);
      const table = company ? nationalHlTable : hlTable;
      if (table === null) {
        return;
      }
      const rowsParam = company ? nationalHlAreaRows : areaRows;
      const ctx = company ? regionCtxNationalHl : regionCtxScopedHl;
      const built = buildHlCompareChartDataForSelection(
        table,
        rowsParam,
        value,
        ctx,
        company ? null : facilityScope,
      );
      out.push({ slotIndex, value, labelJa: built.labelJa, data: built.data });
    });
    return out;
  }, [
    hlTable,
    nationalHlTable,
    nationalHlAreaRows,
    areaRows,
    slots,
    regionCtxNationalHl,
    regionCtxScopedHl,
    facilityScope,
    staffThemeCompare,
  ]);

  const resolvedStaffSeries = useMemo(() => {
    const staffNational = nationalStaffTable;
    if (staffNational === null) {
      return [];
    }
    const out: { slotIndex: number; value: HlCompareSelectionValue; labelJa: string; data: HlCompareChartDatum[] }[] =
      [];
    slots.forEach((value, slotIndex) => {
      if (value === null) {
        return;
      }
      const company = isCompanyCompareSelection(value);
      const table = company ? staffNational : staffTable ?? staffNational;
      if (staffThemeCompare) {
        const rowsParam = company ? nationalStaffAreaRows : nationalStaffAreaRows;
        const ctx = company ? regionCtxNationalStaff : regionCtxScopedStaff;
        const built = buildStaffCompareChartDataForSelection(
          table,
          rowsParam,
          value,
          ctx,
          company ? null : facilityScope,
        );
        out.push({ slotIndex, value, labelJa: built.labelJa, data: built.data });
        return;
      }
      if (hlTable === null && !company) {
        return;
      }
      const rowsParam = company ? nationalHlAreaRows : areaRows;
      const ctx = company ? regionCtxNationalHl : regionCtxScopedHl;
      const built = buildHlCompareChartDataForSelection(
        table,
        rowsParam,
        value,
        ctx,
        company ? null : facilityScope,
      );
      out.push({ slotIndex, value, labelJa: built.labelJa, data: built.data });
    });
    return out;
  }, [
    staffTable,
    nationalStaffTable,
    nationalStaffAreaRows,
    nationalHlAreaRows,
    areaRows,
    slots,
    regionCtxNationalHl,
    regionCtxScopedHl,
    regionCtxNationalStaff,
    regionCtxScopedStaff,
    facilityScope,
    staffThemeCompare,
    hlTable,
  ]);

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

  const hlColumnConfig = useCompareColumnConfig(hlColumnChartData, hlSeriesLabels, hlSeriesColors);
  const staffColumnConfig = useCompareColumnConfig(staffColumnChartData, staffSeriesLabels, staffSeriesColors);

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
    <div className={`AreaManagerFacilityComparePanel ${styles.AreaManagerFacilityComparePanel}`}>
      <p className={styles.intro}>
        {staffThemeCompare
          ? "担当施設と他施設のスタッフアンケート指標（6テーマ）を最大4件まで比較できます。ドロップダウンから全社ベンチマーク・各エリア平均・任意の施設を選べます。"
          : hideHlCompareSection
            ? "比較対象を最大4件まで選べます。ドロップダウンは「会社」「エリア」「施設」に分かれています（会社＝全社平均・全社内の最高／最低エリア・上位10%エリア合算）。この画面は施設スタッフアンケートのみを表示します。"
            : "比較対象を最大4件まで選べます。ドロップダウンは「会社」「エリア」「施設」に分かれています（会社＝全社平均・全社内の最高／最低エリア・上位10%エリア合算）。下の2つのグラフは同じ選択を用いて、ホーム長アンケート（Homelead）と施設スタッフアンケートを表示します（各グラフは横幅いっぱい）。"}
      </p>

      <div className={styles.selectorGrid}>
        {slots.map((value, slotIndex) => {
          const exclude = new Set<HlCompareSelectionValue>();
          for (let j = 0; j < SLOT_COUNT; j += 1) {
            if (j !== slotIndex && slots[j] !== null) {
              exclude.add(slots[j] as HlCompareSelectionValue);
            }
          }
          const grouped = buildAreaFacilityGroupedOptions(
            scopedRosterArea,
            exclude,
            showCompanyGroup,
            nationalAreaRowCount,
          );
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

      <div className={styles.chartsRow}>
        {hideHlCompareSection ? null : (
          <section className={styles.chartCard} aria-labelledby="area-facility-compare-hl-heading">
            <h2 id="area-facility-compare-hl-heading" className={styles.chartTitle}>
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
        )}

        <section className={styles.chartCard} aria-labelledby="area-facility-compare-staff-heading">
          <h2 id="area-facility-compare-staff-heading" className={styles.chartTitle}>
            {staffThemeCompare ? "施設スタッフアンケート（6テーマ指標）" : "施設スタッフアンケート"}
          </h2>
          <div className={styles.chartPlot}>
            {staffTable === null ? (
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
  );
}

"use client";

import type { HeatmapConfig } from "@ant-design/plots";
import { Heatmap } from "@ant-design/plots";
import type { ColumnsType } from "antd/es/table";
import { Empty, Select, Table, Button } from "antd";
import { useMemo, useState } from "react";

import type { FacilityRoster27Area } from "@/features/facilities";
import {
  buildStaffAreaHeatmapCells,
  buildStaffFacilityDecreasedThemeEntries,
  buildStaffFacilityWeakThemeEntries,
  buildStaffThemeRankings,
  getStaffFacilityThemeLabelJa,
  type StaffFacilityThemeInsightEntry,
} from "@/features/hl-surveys/lib/staff-area-kpi-heatmap";
import {
  buildStaffAnonymousEmployeeThemeRows,
  buildStaffAreaThemeTableRows,
  buildStaffFacilityThemeAvgFromRows,
  buildStaffFacilityThemeTableRowsInRosterArea,
  mapStaffAnonymousRowsToAreaThemeRows,
} from "@/features/hl-surveys/lib/staff-area-theme-table";
import {
  STAFF_FACILITY_THEME_DEFS,
  classifyStaffFacilityThemeBand,
} from "@/features/hl-surveys/lib/staff-facility-theme-groups";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import type { StaffFacilityThemeKey } from "@/features/hl-surveys/lib/staff-area-theme-table";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./division-staff-area-insight-panel.module.scss";

type StaffRankTableRow = {
  key: string;
  rank: number;
  areaName: string;
  score: string;
  themeAvg: number;
};

type StaffInsightTableRow = {
  key: string;
  indicatorJa: string;
  score: string;
  themeAvg: number;
  previousScore?: string;
  delta?: string;
};

function scoreCellClassName(themeAvg: number, lik: SurveyIndicatorThresholdsV1["staffThemeLikert"]): string {
  const band = classifyStaffFacilityThemeBand(themeAvg, lik);
  if (band === "good") {
    return styles.scoreGood;
  }
  if (band === "bad") {
    return styles.scoreBad;
  }
  return styles.scoreNormal;
}

const DEFAULT_RANK_THEME: StaffFacilityThemeKey = "motivation";

export type DivisionStaffAreaInsightPanelProps = {
  staffTable: HlSurveyLoadedTable;
  areas: readonly FacilityRoster27Area[];
  thresholds: SurveyIndicatorThresholdsV1;
  /** When set (area manager), heatmap Y-axis is facilities in this roster area; rankings are per 施設. */
  staffInsightScopedRosterArea?: FacilityRoster27Area | null;
  /**
   * Homelead (ホーム長): heatmap Y-axis is anonymized staff (スタッフ1, …); right pane shows weak themes and period decreases.
   * Requires `staffInsightScopedRosterArea` for row metadata and `staffTablePrevious` for the decrease table.
   */
  staffInsightAnonymousEmployees?: boolean;
  staffTablePrevious?: HlSurveyLoadedTable | null;
  /** Full-company dashboard: エリア名 in ranking tables jumps to MGR area-detail tab. */
  onDivisionAreaNameNavigateToMgrTab?: (areaNameJa: string) => void;
};

export function DivisionStaffAreaInsightPanel({
  staffTable,
  areas,
  thresholds,
  staffInsightScopedRosterArea = null,
  staffInsightAnonymousEmployees = false,
  staffTablePrevious = null,
  onDivisionAreaNameNavigateToMgrTab,
}: DivisionStaffAreaInsightPanelProps) {
  const lik = thresholds.staffThemeLikert;
  const [rankThemeKey, setRankThemeKey] = useState<StaffFacilityThemeKey>(DEFAULT_RANK_THEME);
  const isAnonymousStaffMode = staffInsightAnonymousEmployees === true;
  const isFacilityScope = !isAnonymousStaffMode && staffInsightScopedRosterArea !== null;

  const areaRows = useMemo(() => {
    if (isAnonymousStaffMode) {
      if (staffInsightScopedRosterArea === null) {
        return [];
      }
      const anonymousRows = buildStaffAnonymousEmployeeThemeRows(
        staffTable.rows,
        staffTable.columnKeys,
        staffTable.columnTitles,
      );
      return mapStaffAnonymousRowsToAreaThemeRows(anonymousRows, staffInsightScopedRosterArea);
    }
    if (staffInsightScopedRosterArea !== null) {
      return buildStaffFacilityThemeTableRowsInRosterArea(
        staffTable.rows,
        staffTable.columnKeys,
        staffTable.columnTitles,
        staffInsightScopedRosterArea,
        areas,
      );
    }
    return buildStaffAreaThemeTableRows(staffTable.rows, staffTable.columnKeys, staffTable.columnTitles, areas);
  }, [staffTable, areas, staffInsightScopedRosterArea, isAnonymousStaffMode]);

  const facilityThemeAvg = useMemo(
    () => buildStaffFacilityThemeAvgFromRows(staffTable.rows, staffTable.columnKeys, staffTable.columnTitles),
    [staffTable],
  );

  const facilityThemeAvgPrevious = useMemo(() => {
    if (staffTablePrevious === null) {
      return null;
    }
    return buildStaffFacilityThemeAvgFromRows(
      staffTablePrevious.rows,
      staffTablePrevious.columnKeys,
      staffTablePrevious.columnTitles,
    );
  }, [staffTablePrevious]);

  const weakThemeEntries = useMemo(
    () => (isAnonymousStaffMode ? buildStaffFacilityWeakThemeEntries(facilityThemeAvg, thresholds) : []),
    [isAnonymousStaffMode, facilityThemeAvg, thresholds],
  );

  const decreasedThemeEntries = useMemo(
    () =>
      isAnonymousStaffMode
        ? buildStaffFacilityDecreasedThemeEntries(facilityThemeAvg, facilityThemeAvgPrevious)
        : [],
    [isAnonymousStaffMode, facilityThemeAvg, facilityThemeAvgPrevious],
  );

  const heatmapCells = useMemo(
    () => buildStaffAreaHeatmapCells(areaRows, thresholds),
    [areaRows, thresholds],
  );

  const { top3, warnings } = useMemo(
    () => buildStaffThemeRankings(areaRows, rankThemeKey, lik.badBelow),
    [areaRows, rankThemeKey, lik.badBelow],
  );

  const rankThemeLabel = useMemo(() => getStaffFacilityThemeLabelJa(rankThemeKey), [rankThemeKey]);

  const rankTableColumns: ColumnsType<StaffRankTableRow> = useMemo(
    () => [
      { title: "順位", dataIndex: "rank", key: "rank", width: 88, align: "center" },
      {
        title: isFacilityScope ? "施設名" : "エリア名",
        dataIndex: "areaName",
        key: "areaName",
        ellipsis: true,
        render: (text: string) => {
          if (!isFacilityScope && onDivisionAreaNameNavigateToMgrTab !== undefined) {
            return (
              <Button
                type="link"
                className={styles.areaNameNavLink}
                onClick={() => {
                  onDivisionAreaNameNavigateToMgrTab(text);
                }}
              >
                {text}
              </Button>
            );
          }
          return text;
        },
      },
      {
        title: `${rankThemeLabel}（平均）`,
        key: "score",
        width: 120,
        align: "right",
        render: (_: unknown, row: StaffRankTableRow) => (
          <span className={scoreCellClassName(row.themeAvg, lik)}>{row.score}</span>
        ),
      },
    ],
    [isFacilityScope, lik, rankThemeLabel, onDivisionAreaNameNavigateToMgrTab],
  );

  const top3TableRows = useMemo(
    (): StaffRankTableRow[] =>
      top3.map((e, idx) => ({
        key: `top-${e.areaNameJa}`,
        rank: idx + 1,
        areaName: e.areaNameJa,
        score: e.scoreText,
        themeAvg: e.themeAvg,
      })),
    [top3],
  );

  const warningsTableRows = useMemo(
    (): StaffRankTableRow[] =>
      warnings.map((e, idx) => ({
        key: `warn-${e.areaNameJa}`,
        rank: idx + 1,
        areaName: e.areaNameJa,
        score: e.scoreText,
        themeAvg: e.themeAvg,
      })),
    [warnings],
  );

  const insightTableColumns: ColumnsType<StaffInsightTableRow> = useMemo(
    () => [
      {
        title: "指標",
        dataIndex: "indicatorJa",
        key: "indicatorJa",
        ellipsis: true,
      },
      {
        title: "平均スコア",
        key: "score",
        width: 108,
        align: "right",
        render: (_: unknown, row: StaffInsightTableRow) => (
          <span className={scoreCellClassName(row.themeAvg, lik)}>{row.score}</span>
        ),
      },
    ],
    [lik],
  );

  const decreasedTableColumns: ColumnsType<StaffInsightTableRow> = useMemo(
    () => [
      {
        title: "指標",
        dataIndex: "indicatorJa",
        key: "indicatorJa",
        ellipsis: true,
      },
      {
        title: "今回",
        key: "score",
        width: 88,
        align: "right",
        render: (_: unknown, row: StaffInsightTableRow) => (
          <span className={scoreCellClassName(row.themeAvg, lik)}>{row.score}</span>
        ),
      },
      {
        title: "前回",
        dataIndex: "previousScore",
        key: "previousScore",
        width: 88,
        align: "right",
      },
      {
        title: "差分",
        dataIndex: "delta",
        key: "delta",
        width: 72,
        align: "right",
        render: (delta: string | undefined) => (
          <span className={delta !== undefined && delta.startsWith("-") ? styles.scoreBad : styles.scoreNormal}>
            {delta ?? "—"}
          </span>
        ),
      },
    ],
    [lik],
  );

  const mapInsightEntryToRow = (e: StaffFacilityThemeInsightEntry, prefix: string): StaffInsightTableRow => ({
    key: `${prefix}-${e.themeKey}`,
    indicatorJa: e.labelJa,
    score: e.scoreText,
    themeAvg: e.themeAvg,
    previousScore: e.previousScoreText,
    delta: e.deltaText,
  });

  const weakThemeTableRows = useMemo(
    () => weakThemeEntries.map((e) => mapInsightEntryToRow(e, "weak")),
    [weakThemeEntries],
  );

  const decreasedThemeTableRows = useMemo(
    () => decreasedThemeEntries.map((e) => mapInsightEntryToRow(e, "decreased")),
    [decreasedThemeEntries],
  );

  const heatmapHeight = useMemo(() => {
    const rowPx = 44;
    const base = 100;
    return Math.min(720, Math.max(340, base + areaRows.length * rowPx));
  }, [areaRows.length]);

  const heatmapConfig: HeatmapConfig = useMemo(
    () => ({
      data: heatmapCells,
      xField: "metricJa",
      yField: "areaJa",
      colorField: "tone",
      mark: "cell",
      autoFit: true,
      height: heatmapHeight,
      animate: false,
      scale: {
        color: {
          domain: ["bad", "normal", "good", "empty"],
          range: ["#FF4D4F", "#1677FF", "#B7EB8F", "#E8E8E8"],
        },
      },
      axis: {
        x: {
          title: false,
          labelAutoRotate: false,
          labelAutoHide: false,
          tick: true,
          labelFontSize: 11,
        },
        y: {
          title: false,
          tick: true,
          grid: true,
          gridLineDash: [4, 4],
          gridStroke: "#F0F0F0",
          labelFontSize: 14,
        },
      },
      legend: false,
      tooltip: {
        title: (d: { tooltipTitleJa?: string }) => String(d?.tooltipTitleJa ?? ""),
        items: [{ field: "tooltipDetailJa", name: "内訳" }],
      },
    }),
    [heatmapCells, heatmapHeight],
  );

  const themeFilterOptions = useMemo(
    () => STAFF_FACILITY_THEME_DEFS.map((d) => ({ value: d.key, label: d.labelJa })),
    [],
  );

  if (areaRows.length === 0) {
    return (
      <div className={`DivisionStaffAreaInsightPanel ${styles.DivisionStaffAreaInsightPanel}`}>
        <Empty
          description={
            isAnonymousStaffMode
              ? "この施設の施設スタッフ回答がありません。"
              : isFacilityScope
                ? "このエリア内の施設別に表示できる施設スタッフ回答がありません。"
                : "エリア別に表示できる施設スタッフ回答がありません。"
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    );
  }

  return (
    <div className={`DivisionStaffAreaInsightPanel ${styles.DivisionStaffAreaInsightPanel}`}>
      <div className={styles.split}>
        <div className={`${styles.pane} ${styles.paneHalf}`}>
          <div className={`${styles.heatmapShell} ${styles.heatmapChartWrap}`}>
            {heatmapCells.length === 0 ? (
              <Empty description="ヒートマップ用のデータが不足しています。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <Heatmap {...heatmapConfig} />
            )}
          </div>
          <div className={styles.manualLegend} aria-label="ヒートマップの色の意味">
            <div className={styles.legendItem}>
              <span className={styles.legendSwatch} style={{ background: "#B7EB8F" }} aria-hidden />
              <span className={styles.legendText}>良い</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.legendSwatch} style={{ background: "#1677FF" }} aria-hidden />
              <span className={styles.legendText}>標準</span>
            </div>
            <div className={styles.legendItem}>
              <span className={styles.legendSwatch} style={{ background: "#FF4D4F" }} aria-hidden />
              <span className={styles.legendText}>危険</span>
            </div>
          </div>
        </div>
        <div className={`${styles.pane} ${styles.paneHalf}`}>
          {isAnonymousStaffMode ? (
            <>
              <div className={`${styles.rankBlock} ${styles.rankWarn}`}>
                <h4 className={`${styles.rankHeading} ${styles.rankHeadingWarnTitle}`}>
                  <span className={styles.rankHeadingBookmarkWarn} aria-hidden />
                  <span>改善が必要な弱い指標</span>
                </h4>
                {weakThemeEntries.length === 0 ? (
                  <p className={styles.emptyHint}>基準を下回る指標はありません。</p>
                ) : (
                  <Table<StaffInsightTableRow>
                    className={styles.rankTable}
                    size="small"
                    bordered
                    pagination={false}
                    rowKey="key"
                    columns={insightTableColumns}
                    dataSource={weakThemeTableRows}
                  />
                )}
              </div>
              <div className={`${styles.rankBlock} ${styles.rankGood}`}>
                <h4 className={`${styles.rankHeading} ${styles.rankHeadingTop}`}>
                  <span className={styles.rankHeadingBookmark} aria-hidden />
                  <span className={styles.rankHeadingText}>前回調査期から低下した指標</span>
                </h4>
                {staffTablePrevious === null ? (
                  <p className={styles.emptyHint}>前回調査期のデータがないため、比較できません。</p>
                ) : decreasedThemeEntries.length === 0 ? (
                  <p className={styles.emptyHint}>前回調査期と比べて低下した指標はありません。</p>
                ) : (
                  <Table<StaffInsightTableRow>
                    className={styles.rankTable}
                    size="small"
                    bordered
                    pagination={false}
                    rowKey="key"
                    columns={decreasedTableColumns}
                    dataSource={decreasedThemeTableRows}
                  />
                )}
              </div>
            </>
          ) : (
            <>
              <div className={styles.rankFilterRow}>
                <span className={styles.rankFilterLabel} id="staff-area-rank-theme-label">
                  ランキング表示の指標
                </span>
            <Select<StaffFacilityThemeKey>
              className={styles.rankFilterSelect}
              aria-labelledby="staff-area-rank-theme-label"
              value={rankThemeKey}
              options={themeFilterOptions}
              onChange={(v) => {
                setRankThemeKey(v);
              }}
              popupMatchSelectWidth={320}
            />
          </div>
          <div className={`${styles.rankBlock} ${styles.rankGood}`}>
            <h4 className={`${styles.rankHeading} ${styles.rankHeadingTop}`}>
              <span className={styles.rankHeadingBookmark} aria-hidden />
              <span className={styles.rankHeadingText}>
                {`${rankThemeLabel} — ${isFacilityScope ? "上位3施設" : "上位3エリア"}`}
              </span>
            </h4>
            {top3.length === 0 ? (
              <Empty description="ランキングを表示できるデータがありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <Table<StaffRankTableRow>
                className={styles.rankTable}
                size="small"
                bordered
                pagination={false}
                rowKey="key"
                columns={rankTableColumns}
                dataSource={top3TableRows}
              />
            )}
          </div>
          <div className={`${styles.rankBlock} ${styles.rankWarn}`}>
            <h4 className={`${styles.rankHeading} ${styles.rankHeadingWarnTitle}`}>
              <span className={styles.rankHeadingBookmarkWarn} aria-hidden />
              <span>
                {`${rankThemeLabel} — ${isFacilityScope ? "要注意施設（基準未満）" : "要注意エリア（基準未満）"}`}
              </span>
            </h4>
            {warnings.length === 0 ? (
              <p className={styles.emptyHint}>{isFacilityScope ? "基準を下回る施設はありません。" : "基準を下回るエリアはありません。"}</p>
            ) : (
              <Table<StaffRankTableRow>
                className={styles.rankTable}
                size="small"
                bordered
                pagination={false}
                rowKey="key"
                columns={rankTableColumns}
                dataSource={warningsTableRows}
              />
            )}
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

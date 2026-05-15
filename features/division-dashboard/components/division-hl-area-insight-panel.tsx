"use client";

import type { HeatmapConfig } from "@ant-design/plots";
import { Heatmap } from "@ant-design/plots";
import type { ColumnsType } from "antd/es/table";
import { Empty, Select, Table, Button } from "antd";
import { useMemo, useState } from "react";

import type { FacilityRoster27Area } from "@/features/facilities";
import {
  buildHlAreaHeatmapCells,
  buildHlAreaMetricRankings,
  getHlAreaInsightRankMetricSelectOptions,
  getHlAreaInsightRankMetricTitleJa,
  getHlAreaInsightRankScoreColumnTitleJa,
  type HlAreaHeatmapMetricKey,
} from "@/features/hl-surveys/lib/hl-area-kpi-heatmap";
import {
  buildHlAreaPerformanceTableRows,
  buildHlPerRespondentPerformanceRowsInRosterArea,
} from "@/features/hl-surveys/lib/hl-area-performance-table";
import type { HlOverviewBand } from "@/features/hl-surveys/lib/hl-manager-overview-bands";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./division-hl-area-insight-panel.module.scss";

type HlRankTableRow = {
  key: string;
  rank: number;
  areaName: string;
  score: string;
  band: HlOverviewBand;
};

function bandToScoreClass(band: HlOverviewBand): string {
  if (band === "good") {
    return styles.scoreGood;
  }
  if (band === "bad") {
    return styles.scoreBad;
  }
  if (band === "empty") {
    return styles.scoreMuted;
  }
  return styles.scoreNormal;
}

const DEFAULT_RANK_METRIC: HlAreaHeatmapMetricKey = "motivation";

function scopeInsightRankTitleJa(baseTitle: string, scoped: boolean): string {
  if (!scoped) {
    return baseTitle;
  }
  return baseTitle.replace(/^全社/u, "管内").replace(/^全体/u, "管内");
}

export type DivisionHlAreaInsightPanelProps = {
  hlTable: HlSurveyLoadedTable;
  areas: readonly FacilityRoster27Area[];
  thresholds: SurveyIndicatorThresholdsV1;
  /**
   * When set, heatmap Y-axis is one row per HL survey respondent in this area (CSV rows with Q11);
   * rankings list home leads by the selected metric.
   */
  scopedRosterArea?: FacilityRoster27Area | null;
  /** Full-company dashboard: エリア名 in ranking tables jumps to MGR area-detail tab. */
  onDivisionAreaNameNavigateToMgrTab?: (areaNameJa: string) => void;
};

export function DivisionHlAreaInsightPanel({
  hlTable,
  areas,
  thresholds,
  scopedRosterArea = null,
  onDivisionAreaNameNavigateToMgrTab,
}: DivisionHlAreaInsightPanelProps) {
  const [rankMetricKey, setRankMetricKey] = useState<HlAreaHeatmapMetricKey>(DEFAULT_RANK_METRIC);

  const isFacilityScope = scopedRosterArea !== null;

  const areaRows = useMemo(() => {
    if (scopedRosterArea !== null) {
      return buildHlPerRespondentPerformanceRowsInRosterArea(
        hlTable.rows,
        hlTable.columnKeys,
        hlTable.columnTitles,
        scopedRosterArea,
        areas,
      );
    }
    return buildHlAreaPerformanceTableRows(hlTable.rows, hlTable.columnKeys, hlTable.columnTitles, areas);
  }, [hlTable, areas, scopedRosterArea]);

  const heatmapCells = useMemo(
    () => buildHlAreaHeatmapCells(areaRows, thresholds),
    [areaRows, thresholds],
  );

  const { top3, warnings } = useMemo(
    () => buildHlAreaMetricRankings(areaRows, rankMetricKey, thresholds),
    [areaRows, rankMetricKey, thresholds],
  );

  const rankMetricTitle = useMemo(
    () => scopeInsightRankTitleJa(getHlAreaInsightRankMetricTitleJa(rankMetricKey), isFacilityScope),
    [rankMetricKey, isFacilityScope],
  );

  const rankScoreColumnTitle = useMemo(() => getHlAreaInsightRankScoreColumnTitleJa(rankMetricKey), [rankMetricKey]);

  const rankMetricSelectOptions = useMemo(
    () => [...getHlAreaInsightRankMetricSelectOptions()],
    [],
  );

  const rankTableColumns: ColumnsType<HlRankTableRow> = useMemo(
    () => [
      { title: "順位", dataIndex: "rank", key: "rank", width: 88, align: "center" },
      {
        title: isFacilityScope ? "ホーム長（氏名・拠点）" : "エリア名",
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
        title: rankScoreColumnTitle,
        key: "score",
        width: 132,
        align: "right",
        render: (_: unknown, row: HlRankTableRow) => (
          <span className={bandToScoreClass(row.band)}>{row.score}</span>
        ),
      },
    ],
    [rankScoreColumnTitle, isFacilityScope, onDivisionAreaNameNavigateToMgrTab],
  );

  const top3TableRows = useMemo(
    (): HlRankTableRow[] =>
      top3.map((e, idx) => ({
        key: `top-${e.areaNameJa}`,
        rank: idx + 1,
        areaName: e.areaNameJa,
        score: e.scoreText,
        band: e.band,
      })),
    [top3],
  );

  const warningsTableRows = useMemo(
    (): HlRankTableRow[] =>
      warnings.map((e, idx) => ({
        key: `warn-${e.areaNameJa}`,
        rank: idx + 1,
        areaName: e.areaNameJa,
        score: e.scoreText,
        band: e.band,
      })),
    [warnings],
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
          labelFontSize: 12,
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

  if (areaRows.length === 0) {
    return (
      <div className={`DivisionHlAreaInsightPanel ${styles.DivisionHlAreaInsightPanel}`}>
        <Empty
          description={
            isFacilityScope
              ? "このエリアで意欲（Q11）が数値として読み取れるHL回答がありません。"
              : "エリア別に表示できる回答データがありません。"
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </div>
    );
  }

  const rankTopSuffix = isFacilityScope ? "上位3名" : "上位3エリア";
  const rankWarnSuffix = isFacilityScope ? "要注意（基準未満）" : "要注意エリア（基準未満）";
  const warnEmptyHint = isFacilityScope ? "基準を下回るホーム長はいません。" : "基準を下回るエリアはありません。";

  return (
    <div className={`DivisionHlAreaInsightPanel ${styles.DivisionHlAreaInsightPanel}`}>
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
          <div className={styles.rankFilterRow}>
            <span className={styles.rankFilterLabel} id="hl-area-rank-metric-label">
              ランキング表示の指標
            </span>
            <Select<HlAreaHeatmapMetricKey>
              className={styles.rankFilterSelect}
              aria-labelledby="hl-area-rank-metric-label"
              value={rankMetricKey}
              options={rankMetricSelectOptions}
              onChange={(v) => {
                setRankMetricKey(v);
              }}
              popupMatchSelectWidth={360}
            />
          </div>
          <div className={`${styles.rankBlock} ${styles.rankGood}`}>
            <h4 className={`${styles.rankHeading} ${styles.rankHeadingTop}`}>
              <span className={styles.rankHeadingBookmark} aria-hidden />
              <span className={styles.rankHeadingText}>{`${rankMetricTitle} — ${rankTopSuffix}`}</span>
            </h4>
            {top3.length === 0 ? (
              <Empty description="ランキングを表示できるデータがありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <Table<HlRankTableRow>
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
              <span>{`${rankMetricTitle} — ${rankWarnSuffix}`}</span>
            </h4>
            {warnings.length === 0 ? (
              <p className={styles.emptyHint}>{warnEmptyHint}</p>
            ) : (
              <Table<HlRankTableRow>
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
        </div>
      </div>
    </div>
  );
}

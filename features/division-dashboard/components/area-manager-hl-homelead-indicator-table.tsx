"use client";

import type { ColumnsType } from "antd/es/table";
import { Card, Table } from "antd";
import { type ReactNode, useMemo } from "react";

import type { FacilityRoster27Area } from "@/features/facilities";
import {
  buildHlPerRespondentPerformanceRowsInRosterArea,
  type HlAreaPerformanceTableRow,
} from "@/features/hl-surveys/lib/hl-area-performance-table";
import {
  classifyHlIdealRealityGap,
  classifyHlLikertAverageHigherBetter,
  classifyHlLowMotivationWarningBand,
  type HlOverviewBand,
} from "@/features/hl-surveys/lib/hl-manager-overview-bands";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import { useSurveyIndicatorThresholdsStore } from "@/features/hl-surveys/stores/survey-indicator-thresholds-store";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./area-manager-hl-homelead-indicator-table.module.scss";

export type AreaManagerHlHomeleadIndicatorTableProps = {
  hlTable: HlSurveyLoadedTable;
  scopedRosterArea: FacilityRoster27Area;
  areas: readonly FacilityRoster27Area[];
};

function formatLikert5(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "—";
  }
  return (Math.round(value * 100) / 100).toFixed(2);
}

function formatGapPt(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "—";
  }
  return `${(Math.round(value * 100) / 100).toFixed(2)} pt`;
}

function bandToMetricClass(band: HlOverviewBand): string {
  switch (band) {
    case "good":
      return styles.metricGood;
    case "normal":
      return styles.metricNormal;
    case "bad":
      return styles.metricBad;
    default:
      return styles.metricEmpty;
  }
}

function MetricCell({ band, children }: { band: HlOverviewBand; children: ReactNode }) {
  return <span className={bandToMetricClass(band)}>{children}</span>;
}

function sortNullableNumber(a: number | null, b: number | null): number {
  const av = a !== null && !Number.isNaN(a) ? a : null;
  const bv = b !== null && !Number.isNaN(b) ? b : null;
  if (av === null && bv === null) {
    return 0;
  }
  if (av === null) {
    return 1;
  }
  if (bv === null) {
    return -1;
  }
  return av - bv;
}

function buildColumns(thresholds: SurveyIndicatorThresholdsV1): ColumnsType<HlAreaPerformanceTableRow> {
  const lik = thresholds.hlManagerLikert;
  const gapT = thresholds.hlIdealRealityGap;
  const warnT = thresholds.hlLowMotivationWarning;

  return [
    {
      title: "ホーム長（氏名・拠点）",
      dataIndex: "areaNameJa",
      key: "label",
      ellipsis: true,
      width: 280,
      sorter: (a, b) => a.areaNameJa.localeCompare(b.areaNameJa, "ja"),
    },
    {
      title: "意欲（Q11）",
      key: "q11",
      width: 120,
      align: "right",
      defaultSortOrder: "descend",
      sorter: (a, b) => sortNullableNumber(a.motivationAvg, b.motivationAvg),
      render: (_: unknown, r: HlAreaPerformanceTableRow) => {
        const band = classifyHlLikertAverageHigherBetter(r.motivationAvg, lik);
        return <MetricCell band={band}>{formatLikert5(r.motivationAvg)}</MetricCell>;
      },
    },
    {
      title: "成長（Q9）",
      key: "q9",
      width: 120,
      align: "right",
      sorter: (a, b) => sortNullableNumber(a.growthFeelingAvg, b.growthFeelingAvg),
      render: (_: unknown, r: HlAreaPerformanceTableRow) => {
        const band = classifyHlLikertAverageHigherBetter(r.growthFeelingAvg, lik);
        return <MetricCell band={band}>{formatLikert5(r.growthFeelingAvg)}</MetricCell>;
      },
    },
    {
      title: "理想・現実差",
      key: "gap",
      width: 132,
      align: "right",
      sorter: (a, b) => sortNullableNumber(a.idealGap, b.idealGap),
      render: (_: unknown, r: HlAreaPerformanceTableRow) => {
        const band = classifyHlIdealRealityGap(r.idealGap, gapT);
        return <MetricCell band={band}>{formatGapPt(r.idealGap)}</MetricCell>;
      },
    },
    {
      title: "要警戒（意欲≤2）",
      key: "warn",
      width: 140,
      align: "center",
      sorter: (a, b) => a.alertCount - b.alertCount,
      render: (_: unknown, r: HlAreaPerformanceTableRow) => {
        const band = classifyHlLowMotivationWarningBand(r.alertCount, r.headcount, warnT);
        const text = r.alertCount >= 1 ? "該当" : "—";
        return <MetricCell band={band}>{text}</MetricCell>;
      },
    },
    {
      title: "Q10主な課題",
      dataIndex: "topIssueJa",
      key: "q10",
      ellipsis: true,
      sorter: (a, b) => String(a.topIssueJa ?? "").localeCompare(String(b.topIssueJa ?? ""), "ja"),
    },
  ];
}

export function AreaManagerHlHomeleadIndicatorTable({
  hlTable,
  scopedRosterArea,
  areas,
}: AreaManagerHlHomeleadIndicatorTableProps) {
  const thresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);

  const rows = useMemo(
    () =>
      buildHlPerRespondentPerformanceRowsInRosterArea(
        hlTable.rows,
        hlTable.columnKeys,
        hlTable.columnTitles,
        scopedRosterArea,
        areas,
      ),
    [hlTable, scopedRosterArea, areas],
  );

  const columns = useMemo(() => buildColumns(thresholds), [thresholds]);

  return (
    <div className={`AreaManagerHlHomeleadIndicatorTable ${styles.AreaManagerHlHomeleadIndicatorTable}`}>
      <Card className={styles.card} title="ホーム長別の主要指標（HL回答・管内）">
        <Table<HlAreaPerformanceTableRow>
          className={styles.table}
          size="small"
          bordered
          pagination={false}
          rowKey="key"
          scroll={{ x: "max-content" }}
          columns={columns}
          dataSource={rows}
          locale={{ emptyText: "意欲（Q11）が数値として読み取れるHL回答がありません。" }}
        />
      </Card>
    </div>
  );
}

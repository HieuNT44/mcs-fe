"use client";

import { Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import jaLocale from "antd/locale/ja_JP";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

import type { FacilityRoster27Area } from "@/features/facilities";
import { buildHlAreaPerformanceTableRows, type HlAreaPerformanceTableRow } from "@/features/hl-surveys/lib/hl-area-performance-table";
import { classifyHlIdealRealityGap } from "@/features/hl-surveys/lib/hl-manager-overview-bands";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./division-area-performance-table.module.scss";

export type DivisionAreaPerformanceTableProps = {
  hlTable: HlSurveyLoadedTable;
  areas: readonly FacilityRoster27Area[];
  thresholds: SurveyIndicatorThresholdsV1;
  /** Full-company dashboard: エリア名 opens the MGR area-detail tab for that region. */
  onAreaNameNavigateToMgrTab?: (areaNameJa: string) => void;
};

function motivationIsLow(avg: number | null, likert: SurveyIndicatorThresholdsV1["hlManagerLikert"]): boolean {
  return avg !== null && !Number.isNaN(avg) && avg < likert.badBelow;
}

function gapIsHigh(gap: number | null, gapT: SurveyIndicatorThresholdsV1["hlIdealRealityGap"]): boolean {
  if (gap === null || Number.isNaN(gap)) {
    return false;
  }
  return classifyHlIdealRealityGap(gap, gapT) === "bad";
}

function compareNullableNumber(a: number | null, b: number | null): number {
  const an = a !== null && !Number.isNaN(a) ? a : null;
  const bn = b !== null && !Number.isNaN(b) ? b : null;
  if (an === null && bn === null) {
    return 0;
  }
  if (an === null) {
    return 1;
  }
  if (bn === null) {
    return -1;
  }
  return an - bn;
}

export function DivisionAreaPerformanceTable({
  hlTable,
  areas,
  thresholds,
  onAreaNameNavigateToMgrTab,
}: DivisionAreaPerformanceTableProps) {
  const lik = thresholds.hlManagerLikert;
  const gapT = thresholds.hlIdealRealityGap;
  const tableScrollShellRef = useRef<HTMLDivElement>(null);
  const [showBottomScrollHint, setShowBottomScrollHint] = useState(false);

  const dataSource = useMemo(
    () => buildHlAreaPerformanceTableRows(hlTable.rows, hlTable.columnKeys, hlTable.columnTitles, areas),
    [hlTable, areas],
  );

  const columns: ColumnsType<HlAreaPerformanceTableRow> = useMemo(
    () => [
      {
        title: "エリア名",
        dataIndex: "areaNameJa",
        key: "area",
        width: 340,
        className: styles.areaColumn,
        fixed: "left",
        sorter: (a, b) => a.areaNameJa.localeCompare(b.areaNameJa, "ja"),
        render: (_: unknown, row: HlAreaPerformanceTableRow) =>
          onAreaNameNavigateToMgrTab !== undefined ? (
            <button
              type="button"
              className={`${styles.areaNameLink} ${styles.areaNameButton}`}
              onClick={() => {
                onAreaNameNavigateToMgrTab(row.areaNameJa);
              }}
            >
              {row.areaNameJa}
            </button>
          ) : (
            <span>{row.areaNameJa}</span>
          ),
      },
      {
        title: "所属数",
        dataIndex: "headcount",
        key: "headcount",
        width: 112,
        align: "right",
        sorter: (a, b) => a.headcount - b.headcount,
        render: (n: number) => (
          <span>
            {String(n)} <Typography.Text type="secondary">名</Typography.Text>
          </span>
        ),
      },
      {
        title: "意欲平均",
        dataIndex: "motivationAvg",
        key: "motivation",
        width: 124,
        align: "right",
        sorter: (a, b) => compareNullableNumber(a.motivationAvg, b.motivationAvg),
        render: (v: number | null) => (
          <span className={motivationIsLow(v, lik) ? styles.dangerValue : undefined}>
            {v === null ? "—" : (Math.round(v * 100) / 100).toFixed(2)}
          </span>
        ),
      },
      {
        title: "理想ギャップ",
        dataIndex: "idealGap",
        key: "gap",
        width: 132,
        align: "right",
        sorter: (a, b) => compareNullableNumber(a.idealGap, b.idealGap),
        render: (v: number | null) => (
          <span className={gapIsHigh(v, gapT) ? styles.dangerValue : undefined}>
            {v === null ? "—" : `${(Math.round(v * 100) / 100).toFixed(2)} pt`}
          </span>
        ),
      },
      {
        title: "アラート対象",
        dataIndex: "alertCount",
        key: "alert",
        width: 132,
        align: "center",
        defaultSortOrder: "descend",
        sorter: (a, b) => a.alertCount - b.alertCount,
        render: (n: number) => {
          const count = n > 0 ? n : 0;
          const isZero = count === 0;
          return (
            <Tag
              style={{
                margin: 0,
                color: "#FFFFFF",
                background: isZero ? "#52C41A" : "#FF4D4F",
                border: "none",
                borderRadius: 999,
                padding: "2px 10px",
                lineHeight: 1.5,
              }}
            >
              {String(count)} 名
            </Tag>
          );
        },
      },
      {
        title: "主要な課題傾向（Top 1）",
        dataIndex: "topIssueJa",
        key: "issue",
        width: 280,
        sorter: (a, b) => a.topIssueJa.localeCompare(b.topIssueJa, "ja"),
        render: (t: string) => <span className={styles.issueCell}>{t}</span>,
      },
    ],
    [lik, gapT, onAreaNameNavigateToMgrTab],
  );

  useLayoutEffect(() => {
    const root = tableScrollShellRef.current;
    if (root === null) {
      return;
    }

    let cancelled = false;
    let detach: (() => void) | undefined;
    const SLACK_PX = 2;

    const attach = () => {
      detach?.();
      detach = undefined;

      const bodyEl = root.querySelector<HTMLElement>(".ant-table-body");
      if (bodyEl === null) {
        setShowBottomScrollHint(false);
        return;
      }

      const sync = () => {
        if (cancelled) {
          return;
        }
        const { scrollTop, clientHeight, scrollHeight } = bodyEl;
        const canScrollDown = scrollHeight > clientHeight + SLACK_PX;
        const atBottom = scrollTop + clientHeight >= scrollHeight - SLACK_PX;
        setShowBottomScrollHint(canScrollDown && !atBottom);
      };

      const onScroll = () => {
        sync();
      };

      bodyEl.addEventListener("scroll", onScroll, { passive: true });
      const ro = new ResizeObserver(sync);
      ro.observe(bodyEl);
      ro.observe(root);
      sync();

      detach = () => {
        bodyEl.removeEventListener("scroll", onScroll);
        ro.disconnect();
      };
    };

    attach();

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (detach === undefined) {
      timeoutId = setTimeout(() => {
        if (!cancelled) {
          attach();
        }
      }, 0);
    }

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      detach?.();
      setShowBottomScrollHint(false);
    };
  }, [dataSource]);

  return (
    <div className={`DivisionAreaPerformanceTable ${styles.DivisionAreaPerformanceTable}`}>
      <Typography.Title level={5} className={styles.pageSectionTitle}>
        エリア別 パフォーマンス一覧表
      </Typography.Title>
      <div ref={tableScrollShellRef} className={styles.tableBodyHost}>
        <Table<HlAreaPerformanceTableRow>
          className={styles.areaTable}
          bordered
          size="small"
          rowKey="key"
          pagination={false}
          scroll={{ x: 1120, y: 392 }}
          columns={columns}
          dataSource={dataSource}
          rowClassName={(row) => (row.alertCount > 0 ? styles.alertRow : "")}
          locale={{
            ...jaLocale.Table,
            emptyText: "表示できるデータがありません。",
          }}
        />
        <div
          className={`${styles.bottomScrollHint} ${showBottomScrollHint ? styles.bottomScrollHintVisible : ""}`}
          aria-hidden
        />
      </div>
    </div>
  );
}

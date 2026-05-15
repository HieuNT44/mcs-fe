"use client";

import { Button, Empty, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import jaLocale from "antd/locale/ja_JP";
import { useMemo } from "react";

import type { HlAreaMgrHomeManagerStatusRow } from "@/features/hl-surveys/lib/hl-area-mgr-home-manager-status-rows";
import { classifyHlIdealRealityGap } from "@/features/hl-surveys/lib/hl-manager-overview-bands";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";

import styles from "./division-area-mgr-home-manager-status-table.module.scss";

export type DivisionAreaMgrHomeManagerStatusTableProps = {
  rows: readonly HlAreaMgrHomeManagerStatusRow[];
  thresholds: SurveyIndicatorThresholdsV1;
  /** Opens the 「個別回答＆対策」 tab when provided. */
  onOpenIndividualResponses?: () => void;
};

function formatLikertCell(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return "—";
  }
  const r = Math.round(value * 100) / 100;
  if (Math.abs(r - Math.round(r)) < 1e-6) {
    return String(Math.round(r));
  }
  return r.toFixed(1);
}

function formatIdealGapPt(gap: number | null): string {
  if (gap === null || Number.isNaN(gap)) {
    return "—";
  }
  const r = Math.round(gap * 100) / 100;
  if (Math.abs(r - Math.round(r)) < 1e-6) {
    return `${String(Math.round(r))} pt`;
  }
  return `${r.toFixed(1)} pt`;
}

function gapIsHigh(gap: number | null, gapT: SurveyIndicatorThresholdsV1["hlIdealRealityGap"]): boolean {
  if (gap === null || Number.isNaN(gap)) {
    return false;
  }
  return classifyHlIdealRealityGap(gap, gapT) === "bad";
}

export function DivisionAreaMgrHomeManagerStatusTable({
  rows,
  thresholds,
  onOpenIndividualResponses,
}: DivisionAreaMgrHomeManagerStatusTableProps) {
  const gapT = thresholds.hlIdealRealityGap;

  const columns: ColumnsType<HlAreaMgrHomeManagerStatusRow> = useMemo(
    () => [
      {
        title: "事業所",
        key: "facility",
        width: 200,
        render: (_: unknown, r: HlAreaMgrHomeManagerStatusRow) => (
          <div className={styles.facilityCell}>
            {r.facilityBadge !== "" ? (
              <Typography.Text type="secondary" className={styles.facilityBadge}>
                {r.facilityBadge}
              </Typography.Text>
            ) : null}
            <span className={styles.facilityName}>{r.facilityLine !== "" ? r.facilityLine : "—"}</span>
          </div>
        ),
      },
      {
        title: "ホーム長名",
        dataIndex: "managerName",
        key: "managerName",
        width: 140,
        ellipsis: true,
        render: (name: string) => (name !== "" ? name : "—"),
      },
      {
        title: "意欲(Q11)",
        dataIndex: "motivationQ11",
        key: "q11",
        width: 108,
        align: "right",
        render: (v: number | null) => <Typography.Text strong>{formatLikertCell(v)}</Typography.Text>,
      },
      {
        title: "理想ギャップ",
        dataIndex: "idealGapPt",
        key: "gap",
        width: 112,
        align: "right",
        render: (gap: number | null) => {
          const text = formatIdealGapPt(gap);
          const high = gapIsHigh(gap, gapT);
          return (
            <Typography.Text strong className={high ? styles.gapBad : undefined}>
              {text}
            </Typography.Text>
          );
        },
      },
      {
        title: "成長(Q9)",
        dataIndex: "growthQ9",
        key: "q9",
        width: 100,
        align: "right",
        render: (v: number | null) => (
          <Typography.Text strong className={styles.growthStrong}>
            {formatLikertCell(v)}
          </Typography.Text>
        ),
      },
      {
        title: "直面している課題 (Q10)",
        dataIndex: "issueTagsJa",
        key: "q10",
        width: 280,
        onCell: () => ({ className: styles.q10Cell }),
        render: (tags: string[]) =>
          tags.length > 0 ? (
            <div className={styles.tagsWrap}>
              {tags.map((t, i) => (
                <Tag key={`${String(i)}-${t}`} className={styles.tagItem} bordered>
                  {t}
                </Tag>
              ))}
            </div>
          ) : (
            <Typography.Text type="secondary">—</Typography.Text>
          ),
      },
      {
        title: "アクション",
        key: "action",
        width: 168,
        align: "center",
        render: (_: unknown, r: HlAreaMgrHomeManagerStatusRow) => (
          <Button
            type="default"
            size="small"
            className={styles.actionButton}
            disabled={onOpenIndividualResponses === undefined}
            onClick={() => {
              onOpenIndividualResponses?.();
            }}
            aria-label={`${r.facilityLine} ${r.managerName} の詳細`}
          >
            詳細・対策を見る
          </Button>
        ),
      },
    ],
    [gapT, onOpenIndividualResponses],
  );

  return (
    <div className={`DivisionAreaMgrHomeManagerStatusTable ${styles.DivisionAreaMgrHomeManagerStatusTable}`}>
      <Typography.Title level={5} className={styles.pageSectionTitle}>
        所属ホーム長 ステータス一覧
      </Typography.Title>
      {rows.length === 0 ? (
        <Empty description="このエリアに表示できるホーム長回答がありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <div className={styles.tableScrollShell}>
          <Table<HlAreaMgrHomeManagerStatusRow>
            className={styles.statusTable}
            bordered
            size="small"
            rowKey="key"
            pagination={false}
            scroll={{ x: 1120 }}
            columns={columns}
            dataSource={[...rows]}
            locale={{
              ...jaLocale.Table,
              emptyText: "表示できるデータがありません。",
            }}
          />
        </div>
      )}
    </div>
  );
}

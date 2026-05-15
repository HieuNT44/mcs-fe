"use client";

import { WarningFilled } from "@ant-design/icons";
import { Card, Empty } from "antd";
import { useMemo } from "react";

import { buildHlAreaQ10IssueRanking, sumHlQ10TagSelections, type HlAreaQ10IssueRankItem } from "@/features/hl-surveys/lib/hl-area-q10-issue-ranking";
import { computeHlSurveyQuestionAverages, formatHlSurveyAverageCell } from "@/features/hl-surveys/lib/hl-survey-column-averages";
import {
  computeStaffFacilityThemeSummaries,
  pickWorstStaffFacilityThemeSummaries,
  pickWorstStaffFacilityThemeSummariesInBadBand,
  type StaffFacilityThemeSummary,
} from "@/features/hl-surveys/lib/staff-facility-theme-groups";
import type { SurveyIndicatorThresholdsV1 } from "@/features/hl-surveys/lib/survey-indicator-thresholds-schema";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import styles from "./division-company-issues-split-panel.module.scss";

const WARNING_ICON_RED = "#FF4D4F";

export type DivisionCompanyIssuesSplitPanelProps = {
  hlTable?: HlSurveyLoadedTable | null;
  /** Right panel: staff theme issues (facility or company scope). */
  staffTable?: HlSurveyLoadedTable | null;
  /** Left panel: staff theme issues when HL is omitted (e.g. homelead area scope). */
  staffTableLeft?: HlSurveyLoadedTable | null;
  thresholds: SurveyIndicatorThresholdsV1;
  cardTitle?: string;
  leftPanelTitle?: string;
  rightPanelTitle?: string;
};

type StaffIssuesState = {
  rows: StaffRankRow[];
  emptyDescription: string | undefined;
};

type HlRankRow = HlAreaQ10IssueRankItem & { barPct: number };

type StaffRankRow = {
  key: string;
  rank: number;
  labelJa: string;
  avgText: string;
  barPct: number;
};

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

function buildStaffIssuesState(
  staffTable: HlSurveyLoadedTable | null,
  thresholds: SurveyIndicatorThresholdsV1,
): StaffIssuesState {
  if (staffTable === null) {
    return { rows: [], emptyDescription: undefined };
  }
  const averages = computeHlSurveyQuestionAverages(
    [...staffTable.rows],
    staffTable.columnKeys,
    staffTable.columnTitles,
    "facility_staff",
  );
  const summaries = computeStaffFacilityThemeSummaries(
    averages,
    staffTable.columnKeys.length,
    thresholds.staffThemeLikert,
  );
  const hasAnyThemeAvg = summaries.some((s) => s.average !== null && !Number.isNaN(s.average));
  const worstBadBand = pickWorstStaffFacilityThemeSummariesInBadBand(summaries, 5);
  const worstByMean = pickWorstStaffFacilityThemeSummaries(summaries, 5);
  const source = worstBadBand.length > 0 ? worstBadBand : worstByMean;
  const scored = source.flatMap((s: StaffFacilityThemeSummary) => {
    const avg = s.average;
    if (avg === null || Number.isNaN(avg)) {
      return [];
    }
    return [{ s, avg }];
  });
  if (scored.length === 0) {
    if (!hasAnyThemeAvg) {
      return { rows: [], emptyDescription: "テーマ平均を算出できません。" };
    }
    return { rows: [], emptyDescription: "テーマ平均を算出できません。" };
  }
  const minAvg = Math.min(...scored.map((x) => x.avg));
  const maxAvg = Math.max(...scored.map((x) => x.avg));
  const rows = scored.map((x, i) => ({
    key: x.s.key,
    rank: i + 1,
    labelJa: x.s.labelJa,
    avgText: `${formatHlSurveyAverageCell(x.avg)}/5`,
    barPct: barPctFromStaffAverages(x.avg, minAvg, maxAvg),
  }));
  return {
    rows,
    emptyDescription: undefined,
  };
}

function StaffIssuesPanelBody({
  issues,
  staffTable,
  listKeyPrefix,
}: {
  issues: StaffIssuesState;
  staffTable: HlSurveyLoadedTable | null;
  listKeyPrefix: string;
}) {
  return (
    <>
      {staffTable === null ? (
        <Empty description="施設スタッフアンケートのデータがありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : issues.rows.length === 0 ? (
        <Empty
          description={issues.emptyDescription ?? "テーマ平均を算出できません。"}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <ul className={styles.rankList}>
          {issues.rows.map((row) => (
            <li key={`${listKeyPrefix}-${row.key}`} className={styles.rankItem}>
              <div className={styles.rankRow}>
                <span className={styles.rankLabel}>
                  {String(row.rank)}. {row.labelJa}
                </span>
                <span className={styles.rankMeta}>
                  平均 {row.avgText}{" "}
                  <span className={styles.rankPct}>({String(row.barPct)}%)</span>
                </span>
              </div>
              <div className={styles.barTrack}>
                <div className={styles.barFill} style={{ width: `${String(row.barPct)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function DivisionCompanyIssuesSplitPanel({
  hlTable = null,
  staffTable = null,
  staffTableLeft = null,
  thresholds,
  cardTitle = "全社トップ5課題",
  leftPanelTitle,
  rightPanelTitle = "スタッフに関する課題",
}: DivisionCompanyIssuesSplitPanelProps) {
  const leftUsesStaffTable = staffTableLeft !== null;
  const resolvedLeftTitle =
    leftPanelTitle ??
    (leftUsesStaffTable
      ? "所属エリア全体で見られる課題（テーマ平均）"
      : "ホーム長に関する課題");
  const hlRows: HlRankRow[] = useMemo(() => {
    if (hlTable === null) {
      return [];
    }
    const items = buildHlAreaQ10IssueRanking(hlTable.rows, hlTable.columnKeys, hlTable.columnTitles, 5);
    const totalSelections = sumHlQ10TagSelections(hlTable.rows, hlTable.columnKeys, hlTable.columnTitles);
    return items.map((i) => ({
      ...i,
      barPct: barPctOfHlQ10Total(i.count, totalSelections),
    }));
  }, [hlTable]);

  const staffIssuesLeft = useMemo(
    () => buildStaffIssuesState(staffTableLeft, thresholds),
    [staffTableLeft, thresholds],
  );

  const staffIssues = useMemo(
    () => buildStaffIssuesState(staffTable, thresholds),
    [staffTable, thresholds],
  );

  if (hlTable === null && staffTable === null && staffTableLeft === null) {
    return null;
  }

  return (
    <Card
      className={`DivisionCompanyIssuesSplitPanel ${styles.root}`}
      title={<span className={styles.cardTitle}>{cardTitle}</span>}
      styles={{
        header: {
          fontSize: 16,
          paddingTop: 14,
          paddingBottom: 14,
          paddingInline: 20,
        },
      }}
    >
      <div className={styles.split}>
        <div className={styles.panel}>
          <div className={styles.rankingHead}>
            <WarningFilled
              className={styles.rankingHeadIcon}
              style={{ color: WARNING_ICON_RED }}
              aria-hidden
            />
            <span className={styles.rankingHeadTitle}>{resolvedLeftTitle}</span>
          </div>
          {leftUsesStaffTable ? (
            <StaffIssuesPanelBody issues={staffIssuesLeft} staffTable={staffTableLeft} listKeyPrefix="staff-left" />
          ) : hlTable === null ? (
            <Empty description="HLアンケートのデータがありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : hlRows.length === 0 ? (
            <Empty description="集計できるQ10の回答がありません。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <ul className={styles.rankList}>
              {hlRows.map((row) => (
                <li key={`hl-${String(row.rank)}-${row.issueJa}`} className={styles.rankItem}>
                  <div className={styles.rankRow}>
                    <span className={styles.rankLabel}>
                      {String(row.rank)}. {row.issueJa}
                    </span>
                    <span className={styles.rankMeta}>
                      {String(row.count)}件 <span className={styles.rankPct}>({String(row.barPct)}%)</span>
                    </span>
                  </div>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: `${String(row.barPct)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.panel}>
          <div className={styles.rankingHead}>
            <WarningFilled
              className={styles.rankingHeadIcon}
              style={{ color: WARNING_ICON_RED }}
              aria-hidden
            />
            <span className={styles.rankingHeadTitle}>{rightPanelTitle}</span>
          </div>
          <StaffIssuesPanelBody issues={staffIssues} staffTable={staffTable} listKeyPrefix="staff-right" />
        </div>
      </div>
    </Card>
  );
}

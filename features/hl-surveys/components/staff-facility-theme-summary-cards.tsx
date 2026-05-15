"use client";

import { Card, Tag, Typography } from "antd";

import { formatHlSurveyAverageCell } from "../lib/hl-survey-column-averages";
import type { LikertBandThresholds } from "../lib/survey-indicator-thresholds-schema";
import type { StaffFacilityThemeBand, StaffFacilityThemeSummary } from "../lib/staff-facility-theme-groups";

import styles from "./staff-facility-theme-summary-cards.module.scss";

function bandLabelJa(band: StaffFacilityThemeBand): string {
  switch (band) {
    case "bad":
      return "要改善";
    case "normal":
      return "標準";
    case "good":
      return "良好";
    default:
      return "—";
  }
}

function bandTagColor(band: StaffFacilityThemeBand): string {
  switch (band) {
    case "bad":
      return "#CF1322";
    case "normal":
      return "#1677FF";
    case "good":
      return "#389E0D";
    default:
      return "#8C8C8C";
  }
}

function LegendBandTag({ band, children }: { band: "bad" | "normal" | "good"; children: string }) {
  return (
    <Tag
      style={{
        margin: 0,
        color: "#FFFFFF",
        background: bandTagColor(band),
        border: "none",
        verticalAlign: "middle",
      }}
    >
      {children}
    </Tag>
  );
}

function cardClassForBand(band: StaffFacilityThemeBand): string {
  switch (band) {
    case "bad":
      return styles.cardBad;
    case "normal":
      return styles.cardNormal;
    case "good":
      return styles.cardGood;
    default:
      return styles.cardEmpty;
  }
}

export type StaffFacilityThemeSummaryCardsProps = {
  items: StaffFacilityThemeSummary[];
  filterActive: boolean;
  likertThresholds: LikertBandThresholds;
};

export function StaffFacilityThemeSummaryCards({
  items,
  filterActive,
  likertThresholds,
}: StaffFacilityThemeSummaryCardsProps) {
  return (
    <div className={`StaffFacilityThemeSummaryCards ${styles.root}`}>
      <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 12 }}>
        テーマ別の平均点
      </Typography.Title>
      <Typography.Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
        {filterActive
          ? "現在のフィルターに一致する回答のみを集計しています。"
          : "全回答を集計しています。"}
      </Typography.Text>
      <div className={styles.grid}>
        {items.map((item) => {
          const scoreText = formatHlSurveyAverageCell(item.average);
          const qList = item.questionIds.join("、");
          return (
            <Card
              key={item.key}
              size="small"
              className={`${styles.card} ${cardClassForBand(item.band)}`}
              styles={{ body: { padding: 16 } }}
            >
              <div className={styles.cardTitle}>{item.labelJa}</div>
              <div className={styles.score}>{scoreText}</div>
              <Tag
                style={{
                  margin: 0,
                  color: "#FFFFFF",
                  background: bandTagColor(item.band),
                  border: "none",
                }}
              >
                {bandLabelJa(item.band)}
              </Tag>
              <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
                関連設問: {qList}
              </Typography.Paragraph>
            </Card>
          );
        })}
      </div>
      <div className={styles.legend}>
        <span className={styles.legendIntro}>判定基準（テーマ平均）</span>
        <div className={styles.legendItems}>
          <span>{formatHlSurveyAverageCell(likertThresholds.badBelow)}未満</span>
          <LegendBandTag band="bad">要改善</LegendBandTag>
          <span className={styles.legendSep}>·</span>
          <span>
            {formatHlSurveyAverageCell(likertThresholds.badBelow)}以上
            {formatHlSurveyAverageCell(likertThresholds.goodFrom)}未満
          </span>
          <LegendBandTag band="normal">標準</LegendBandTag>
          <span className={styles.legendSep}>·</span>
          <span>{formatHlSurveyAverageCell(likertThresholds.goodFrom)}以上</span>
          <LegendBandTag band="good">良好</LegendBandTag>
        </div>
      </div>
    </div>
  );
}

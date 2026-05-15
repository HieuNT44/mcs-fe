"use client";

import { QuestionCircleOutlined } from "@ant-design/icons";
import { Card, Tag, Tooltip, Typography } from "antd";
import type { ReactNode } from "react";

import {
  classifyHlIdealRealityGap,
  classifyHlLikertAverageHigherBetter,
  classifyHlLowMotivationWarningBand,
  type HlOverviewBand,
} from "../lib/hl-manager-overview-bands";
import { formatHlSurveyAverageCell } from "../lib/hl-survey-column-averages";
import type { HlManagerOverviewMetrics } from "../lib/hl-manager-overview-metrics";
import type { SurveyIndicatorThresholdsV1 } from "../lib/survey-indicator-thresholds-schema";

import styles from "./hl-manager-overview-cards.module.scss";

export type HlManagerOverviewCardsProps = {
  metrics: HlManagerOverviewMetrics;
  filterActive: boolean;
  thresholds: SurveyIndicatorThresholdsV1;
};

function bandLabelJa(band: HlOverviewBand): string {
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

function bandTagColor(band: HlOverviewBand): string {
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

function cardClassForBand(band: HlOverviewBand): string {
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

function MetricTooltipBody({ meaning, calculation }: { meaning: string; calculation: string }) {
  return (
    <div className={styles.tooltipBody}>
      <div className={styles.tooltipSection}>
        <span className={styles.tooltipLabel}>意味</span>
        <p className={styles.tooltipText}>{meaning}</p>
      </div>
      <div className={styles.tooltipSection}>
        <span className={styles.tooltipLabel}>算出</span>
        <p className={styles.tooltipText}>{calculation}</p>
      </div>
    </div>
  );
}

export function HlManagerOverviewCards({ metrics, filterActive, thresholds }: HlManagerOverviewCardsProps) {
  const {
    companyMotivationAvg,
    growthFeelingAvg,
    idealRealityGap,
    warningMotivationLe2Count,
    validMotivationResponseCount,
  } = metrics;

  const lik = thresholds.hlManagerLikert;
  const gapT = thresholds.hlIdealRealityGap;
  const warnT = thresholds.hlLowMotivationWarning;

  const motivationBand = classifyHlLikertAverageHigherBetter(companyMotivationAvg, lik);
  const growthBand = classifyHlLikertAverageHigherBetter(growthFeelingAvg, lik);
  const gapBand = classifyHlIdealRealityGap(idealRealityGap, gapT);
  const warnBand = classifyHlLowMotivationWarningBand(
    warningMotivationLe2Count,
    validMotivationResponseCount,
    warnT,
  );

  const gapText = formatHlSurveyAverageCell(idealRealityGap);
  const warnScoreText =
    validMotivationResponseCount === 0
      ? "—"
      : `${String(warningMotivationLe2Count)} 件`;

  const renderCard = (
    band: HlOverviewBand,
    title: string,
    scoreNode: ReactNode,
    footnote: ReactNode,
    tooltip: { meaning: string; calculation: string },
  ) => (
    <Card
      size="small"
      className={`${styles.card} ${cardClassForBand(band)}`}
      styles={{ body: { padding: 16 } }}
    >
      <div className={styles.cardTitleRow}>
        <div className={styles.cardTitle}>{title}</div>
        <Tooltip
          color="#FFFFFF"
          title={<MetricTooltipBody meaning={tooltip.meaning} calculation={tooltip.calculation} />}
          placement="topLeft"
          styles={{ root: { maxWidth: 440 } }}
        >
          <QuestionCircleOutlined className={styles.titleInfoIcon} aria-label="指標の説明" />
        </Tooltip>
      </div>
      <div className={styles.score}>{scoreNode}</div>
      <Tag
        style={{
          margin: 0,
          color: "#FFFFFF",
          background: bandTagColor(band),
          border: "none",
        }}
      >
        {bandLabelJa(band)}
      </Tag>
      <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
        {footnote}
      </Typography.Paragraph>
    </Card>
  );

  return (
    <div className={`HlManagerOverviewCards ${styles.root}`}>
      <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 12 }}>
        主要指標（HL）
      </Typography.Title>
      <Typography.Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
        {filterActive
          ? "現在のフィルターに一致する回答のみを集計しています。"
          : "全回答を集計しています。"}
      </Typography.Text>
      <div className={styles.grid}>
        {renderCard(
          motivationBand,
          "全社意欲平均（5点満点）",
          formatHlSurveyAverageCell(companyMotivationAvg),
          "設問11（現在のモチベーション）の平均",
          {
            meaning:
              "全社のホーム長（HL）が回答した「現在のモチベーション」の水準を、1つの数値で把握するための指標です。高いほど意欲が高い傾向があると解釈できます。",
            calculation:
              "設問11（1〜5点の数値）について、各行で数値として解釈できる回答のみを用い、その算術平均を求めます。画面上部のフィルターを適用している場合は、該当する回答行のみで再計算します。",
          },
        )}
        {renderCard(
          growthBand,
          "成長実感（Q9）平均",
          formatHlSurveyAverageCell(growthFeelingAvg),
          "設問9（個人の成長実感）の平均",
          {
            meaning:
              "HL個人が「仕事を通じて成長できている」とどれほど実感しているかの、全体の傾向を示します。ケア現場での育成やキャリア実感の把握に使えます。",
            calculation:
              "設問9（1〜5点）について、数値として解釈できる回答のみの算術平均です。フィルター適用時は該当行のみで計算します。",
          },
        )}
        {renderCard(
          gapBand,
          "全体 理想・現実ギャップ",
          gapText,
          "平均(Q1) − 平均(Q2)（理想のビジョン − 事業所への浸透）",
          {
            meaning:
              "「理想として掲げる事業所ビジョン（設問1）」と「現場での浸透度（設問2）」の平均の差を表します。差が大きいほど、理想と現場認識の乖離が大きい可能性があります。",
            calculation:
              "設問1および設問2それぞれについて、数値回答のみで算術平均を求め、平均(Q1) − 平均(Q2) とします。フィルター適用時は該当行のみで両設問の平均を算出してから差を取ります。",
          },
        )}
        {renderCard(
          warnBand,
          "要警戒（意欲2以下）",
          warnScoreText,
          <>
            設問11が2点以下の回答数
            {validMotivationResponseCount > 0
              ? `（有効回答 ${String(validMotivationResponseCount)} 件中）`
              : null}
          </>,
          {
            meaning:
              "意欲が著しく低い（2点以下）と回答した件数です。フォローや面談の優先度を検討する際の目安にできます。",
            calculation:
              "設問11を数値として読み取れる回答のうち、値が2以下の行を件数します。脚注の「有効回答」は、設問11が数値として解釈できた行数です。フィルター適用時は該当行のみで件数します。",
          },
        )}
      </div>
      <div className={styles.legend}>
        <span className={styles.legendIntro}>判定基準</span>
        <div className={styles.legendBlock}>
          <span className={styles.legendIntro} style={{ fontSize: 12, marginBottom: 4 }}>
            設問平均（意欲・成長実感）
          </span>
          <div className={styles.legendItems}>
            <span>{formatHlSurveyAverageCell(lik.badBelow)}未満</span>
            <LegendBandTag band="bad">要改善</LegendBandTag>
            <span className={styles.legendSep}>·</span>
            <span>
              {formatHlSurveyAverageCell(lik.badBelow)}以上{formatHlSurveyAverageCell(lik.goodFrom)}未満
            </span>
            <LegendBandTag band="normal">標準</LegendBandTag>
            <span className={styles.legendSep}>·</span>
            <span>{formatHlSurveyAverageCell(lik.goodFrom)}以上</span>
            <LegendBandTag band="good">良好</LegendBandTag>
          </div>
        </div>
        <div className={styles.legendBlock}>
          <span className={styles.legendIntro} style={{ fontSize: 12, marginBottom: 4 }}>
            理想・現実ギャップ（平均の点差）
          </span>
          <div className={styles.legendItems}>
            <span>{formatHlSurveyAverageCell(gapT.goodAtMost)}以下</span>
            <LegendBandTag band="good">良好</LegendBandTag>
            <span className={styles.legendSep}>·</span>
            <span>
              {formatHlSurveyAverageCell(gapT.goodAtMost)}超{formatHlSurveyAverageCell(gapT.normalAtMost)}以下
            </span>
            <LegendBandTag band="normal">標準</LegendBandTag>
            <span className={styles.legendSep}>·</span>
            <span>{formatHlSurveyAverageCell(gapT.normalAtMost)}超</span>
            <LegendBandTag band="bad">要改善</LegendBandTag>
          </div>
        </div>
        <div className={styles.legendBlock}>
          <span className={styles.legendIntro} style={{ fontSize: 12, marginBottom: 4 }}>
            要警戒（設問11が2点以下の件数）
          </span>
          <div className={styles.legendItems}>
            <span>0件</span>
            <LegendBandTag band="good">良好</LegendBandTag>
            <span className={styles.legendSep}>·</span>
            <span>
              1件以上かつ全体の{String(Math.round(warnT.badShareFrom * 100))}%未満
            </span>
            <LegendBandTag band="normal">標準</LegendBandTag>
            <span className={styles.legendSep}>·</span>
            <span>全体の{String(Math.round(warnT.badShareFrom * 100))}%以上</span>
            <LegendBandTag band="bad">要改善</LegendBandTag>
          </div>
        </div>
        <Typography.Text type="secondary" style={{ fontSize: 12, display: "block", marginTop: 4 }}>
          理想・現実ギャップは設問1・2の平均点差です。要警戒は設問11の数値回答が2以下の件数です。
        </Typography.Text>
      </div>
    </div>
  );
}

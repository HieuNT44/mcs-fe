import type { HlOverviewBand } from "./hl-manager-overview-bands";

export type HlDashboardEvalBadgeTone = "danger" | "warning";

export type HlDashboardEvalBadge = {
  key: string;
  tone: HlDashboardEvalBadgeTone;
  messageJa: string;
};

/** Values needed to compare participation and warning share (same rules as division HL KPI cards). */
export type HlDashboardEvalSnapshot = {
  companyMotivationAvg: number | null;
  growthFeelingAvg: number | null;
  idealRealityGap: number | null;
  warningMotivationLe2Count: number;
  validMotivationResponseCount: number;
  responseDenominatorRows: number;
};

function responseRatio(snapshot: HlDashboardEvalSnapshot): number | null {
  if (snapshot.responseDenominatorRows <= 0) {
    return null;
  }
  return snapshot.validMotivationResponseCount / snapshot.responseDenominatorRows;
}

function isStrictlyLess(a: number, b: number): boolean {
  return a < b - 1e-9;
}

function formatAbsNumber(value: number, decimals: number): string {
  const factor = 10 ** decimals;
  const n = Math.round(Math.abs(value) * factor) / factor;
  return n.toFixed(decimals);
}

/**
 * HL dashboard headline badges: danger when thresholds are worst, and yellow **warning** pills
 * per headline metric that **decreased** vs the previous survey (response fill ratio, motivation
 * avg, growth avg). Each message names the indicator and the drop magnitude.
 */
export function buildHlDashboardEvalBadges(args: {
  bands: {
    response: HlOverviewBand;
    motivation: HlOverviewBand;
    growth: HlOverviewBand;
    gap: HlOverviewBand;
    warn: HlOverviewBand;
  };
  current: HlDashboardEvalSnapshot;
  previous: HlDashboardEvalSnapshot | null;
}): HlDashboardEvalBadge[] {
  const dangers: HlDashboardEvalBadge[] = [];
  const warnings: HlDashboardEvalBadge[] = [];
  const { bands, current, previous } = args;

  if (bands.response === "bad") {
    dangers.push({
      key: "response-danger",
      tone: "danger",
      messageJa:
        "有効回答の充足度が基準を大きく下回っており、集計の代表性に危険があります。調査周知・回収の抜本強化が必要です。",
    });
  }
  if (bands.motivation === "bad") {
    dangers.push({
      key: "motivation-danger",
      tone: "danger",
      messageJa:
        "全社意欲平均が基準を下回る危険な水準です。介入と改善施策の優先実施、および現場フォローが必要です。",
    });
  }
  if (bands.growth === "bad") {
    dangers.push({
      key: "growth-danger",
      tone: "danger",
      messageJa:
        "成長実感（Q9）の全社平均が基準を下回る危険な水準です。育成・現場支援の抜本見直しが必要です。",
    });
  }
  if (bands.gap === "bad") {
    dangers.push({
      key: "gap-danger",
      tone: "danger",
      messageJa:
        "理想と現場実感のギャップが大きく、危険水準です。ビジョン浸透と対話の強化など、構造的な是正が必要です。",
    });
  }
  if (bands.warn === "bad") {
    dangers.push({
      key: "warn-danger",
      tone: "danger",
      messageJa:
        "意欲が著しく低い回答の割合が高く、要警戒水準に達しています。面談・フォロー体制の強化が急務です。",
    });
  }

  if (previous !== null) {
    const currR = responseRatio(current);
    const prevR = responseRatio(previous);
    if (bands.response !== "bad" && currR !== null && prevR !== null && isStrictlyLess(currR, prevR)) {
      const pp = (currR - prevR) * 100;
      warnings.push({
        key: "response-warn",
        tone: "warning",
        messageJa: `「有効回答の充足率」は前回調査より${formatAbsNumber(pp, 1)}ポイント低下しています。未取得の把握と回収の見直しを進めてください。`,
      });
    }

    if (
      bands.motivation !== "bad" &&
      current.companyMotivationAvg !== null &&
      previous.companyMotivationAvg !== null &&
      !Number.isNaN(current.companyMotivationAvg) &&
      !Number.isNaN(previous.companyMotivationAvg) &&
      isStrictlyLess(current.companyMotivationAvg, previous.companyMotivationAvg)
    ) {
      const d = current.companyMotivationAvg - previous.companyMotivationAvg;
      warnings.push({
        key: "motivation-warn",
        tone: "warning",
        messageJa: `「全社意欲平均（5点満点）」は前回調査より${formatAbsNumber(d, 2)}pt低下しています。内容を確認し、改善を進めてください。`,
      });
    }

    if (
      bands.growth !== "bad" &&
      current.growthFeelingAvg !== null &&
      previous.growthFeelingAvg !== null &&
      !Number.isNaN(current.growthFeelingAvg) &&
      !Number.isNaN(previous.growthFeelingAvg) &&
      isStrictlyLess(current.growthFeelingAvg, previous.growthFeelingAvg)
    ) {
      const d = current.growthFeelingAvg - previous.growthFeelingAvg;
      warnings.push({
        key: "growth-warn",
        tone: "warning",
        messageJa: `「成長実感（Q9）平均」は前回調査より${formatAbsNumber(d, 2)}pt低下しています。内容を確認し、改善を進めてください。`,
      });
    }
  }

  return [...dangers, ...warnings];
}

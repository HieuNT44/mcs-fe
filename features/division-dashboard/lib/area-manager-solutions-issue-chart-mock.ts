import type { RadarConfig } from "@ant-design/plots";

import { HL_AREA_MGR_COMPARE_QUESTION_SHORT_JA } from "@/features/hl-surveys/lib/hl-area-mgr-question-compare";

export const COMPANY_SERIES_LABEL_JA = "全社平均";

export type AreaManagerMockIssueKpi = {
  labelJa: string;
  valueJa: string;
};

export type AreaManagerMockIssueRadarDatum = {
  question: string;
  series: string;
  mean: number;
  meanLabel: string;
};

function hashSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + (id.charCodeAt(i) ?? 0)) % 10000;
  }
  return h;
}

/** Scope-level overview KPIs (facility or area aggregate). */
export function buildMockScopeOverviewKpis(scopeKey: string): readonly AreaManagerMockIssueKpi[] {
  const h = hashSeed(scopeKey);
  const motivation = 2 + (h % 3);
  const gap = 1 + (h % 2);
  const growth = 2 + ((h >> 3) % 3);
  return [
    { labelJa: "意欲", valueJa: `${String(motivation)}/5` },
    { labelJa: "理想ギャップ", valueJa: `${String(gap)} pt` },
    { labelJa: "成長（Q9）", valueJa: `${String(growth)}/5` },
  ];
}

export function buildMockScopeRadarData(
  scopeKey: string,
  scopeSeriesLabelJa: string,
  baselineSeriesLabelJa: string,
): readonly AreaManagerMockIssueRadarDatum[] {
  const h = hashSeed(scopeKey);
  const out: AreaManagerMockIssueRadarDatum[] = [];
  for (let q = 1; q <= 9; q += 1) {
    const question = HL_AREA_MGR_COMPARE_QUESTION_SHORT_JA[q] ?? `Q${String(q)}`;
    const scopeRaw = 2.2 + ((h + q * 17) % 28) / 10;
    const baselineRaw = 3.0 + ((h + q * 11) % 15) / 10;
    const scopeMean = Math.min(5, Math.max(1, Math.round(scopeRaw * 100) / 100));
    const baselineMean = Math.min(5, Math.max(1, Math.round(baselineRaw * 100) / 100));
    out.push({
      question,
      series: scopeSeriesLabelJa,
      mean: scopeMean,
      meanLabel: scopeMean.toFixed(2),
    });
    out.push({
      question,
      series: baselineSeriesLabelJa,
      mean: baselineMean,
      meanLabel: baselineMean.toFixed(2),
    });
  }
  return out;
}

export function buildScopeRadarConfig(
  data: readonly AreaManagerMockIssueRadarDatum[],
  scopeSeriesLabelJa: string,
  baselineSeriesLabelJa: string,
  height = 320,
): RadarConfig {
  return {
    data: [...data],
    xField: "question",
    yField: "mean",
    colorField: "series",
    coordinateType: "polar",
    autoFit: true,
    height,
    animate: false,
    scale: {
      x: { padding: 0.5, align: 0 },
      y: { domainMin: 0, domainMax: 5, tickCount: 6, nice: false },
      color: {
        domain: [scopeSeriesLabelJa, baselineSeriesLabelJa],
        range: ["#4285F4", "#9E9E9E"],
      },
    },
    axis: {
      x: {
        grid: true,
        gridLineWidth: 1,
        tick: false,
        gridLineDash: [0, 0],
        line: false,
        title: false,
        labelFontSize: 11,
      },
      y: {
        zIndex: 1,
        title: false,
        gridConnect: "line",
        gridLineWidth: 1,
        gridLineDash: [0, 0],
        tickCount: 6,
        labelFill: "#9CA3AF",
        labelFontSize: 10,
      },
    },
    area: {
      style: {
        fillOpacity: 0.35,
      },
    },
    style: {
      lineWidth: 2,
    },
    legend: {
      color: {
        position: "bottom",
        layout: { justifyContent: "center" },
        itemMarker: "square",
        itemMarkerSize: 14,
        itemLabelFontSize: 12,
        itemLabelFontWeight: 500,
        itemLabelFill: "#374151",
        itemSpacing: [12, 10, 10],
      },
    },
    tooltip: {
      title: (d: AreaManagerMockIssueRadarDatum) => d.question,
      items: [{ field: "meanLabel", name: "" }],
    },
  };
}

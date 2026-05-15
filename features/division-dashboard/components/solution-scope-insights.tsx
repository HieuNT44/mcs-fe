"use client";

import { Radar } from "@ant-design/plots";
import { Typography } from "antd";
import { useMemo } from "react";

import { buildScopeRadarConfig } from "../lib/area-manager-solutions-issue-chart-mock";
import type { AreaManagerSolutionsMockBundle } from "../lib/area-manager-solutions-mock";

import styles from "./area-manager-solutions-panel.module.scss";

export type SolutionScopeInsightsProps = {
  bundle: Pick<
    AreaManagerSolutionsMockBundle,
    | "overviewKpis"
    | "radarData"
    | "radarScopeLabelJa"
    | "radarBaselineLabelJa"
    | "radarTitleJa"
  >;
};

export function SolutionScopeInsights({ bundle }: SolutionScopeInsightsProps) {
  const radarConfig = useMemo(
    () =>
      buildScopeRadarConfig(
        bundle.radarData,
        bundle.radarScopeLabelJa,
        bundle.radarBaselineLabelJa,
      ),
    [bundle.radarBaselineLabelJa, bundle.radarData, bundle.radarScopeLabelJa],
  );

  return (
    <>
      <section className={styles.scopeSection} aria-labelledby="solutions-scope-kpi-heading">
        <Typography.Text id="solutions-scope-kpi-heading" className={styles.scopeSectionTitle}>
          主要指標
        </Typography.Text>
        <div className={styles.scopeMetricsRow}>
          {bundle.overviewKpis.map((kpi) => (
            <div key={kpi.labelJa} className={styles.scopeMetricChip}>
              <span className={styles.scopeMetricLabel}>{kpi.labelJa}</span>
              <span className={styles.scopeMetricValue}>{kpi.valueJa}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={styles.scopeSection} aria-labelledby="solutions-scope-radar-heading">
        <Typography.Text id="solutions-scope-radar-heading" className={styles.scopeSectionTitle}>
          {bundle.radarTitleJa}
        </Typography.Text>
        <div className={styles.scopeRadarBlock}>
          <div className={styles.scopeRadarPlot}>
            {bundle.radarData.length > 0 ? <Radar {...radarConfig} /> : null}
          </div>
        </div>
      </section>
    </>
  );
}

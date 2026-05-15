"use client";

import {
  BarChartOutlined,
  BuildOutlined,
  BulbOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { Alert, Empty } from "antd";
import { useMemo, useState } from "react";

import type { FacilityRoster27Area } from "@/features/facilities";
import { facilityRoster27 } from "@/features/facilities";
import {
  buildHlAreaPerformanceTableRows,
  sliceHlSurveyLoadedTableByRosterArea,
} from "@/features/hl-surveys/lib/hl-area-performance-table";
import { useSurveyIndicatorThresholdsStore } from "@/features/hl-surveys/stores/survey-indicator-thresholds-store";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import { AreaManagerFacilityComparePanel } from "./area-manager-facility-compare-panel";
import { AreaManagerHlHomeleadIndicatorTable } from "./area-manager-hl-homelead-indicator-table";
import { AreaManagerSolutionsPanel } from "./area-manager-solutions-panel";
import { DivisionAreaMgrPanel } from "./division-area-mgr-panel";
import { DivisionCompanyIssuesSplitPanel } from "./division-company-issues-split-panel";
import { DivisionHlKpiCards } from "./division-hl-kpi-cards";
import { DivisionStaffKpiCards } from "./division-staff-kpi-cards";
import styles from "./division-company-summary-dashboard.module.scss";

type AreaMgrTabKey = "summary" | "facilities" | "compare" | "solutions";

const AREA_MANAGER_DASH_TABS: readonly {
  key: AreaMgrTabKey;
  label: string;
  Icon: typeof BarChartOutlined;
}[] = [
  { key: "summary", label: "エリアサマリー", Icon: BarChartOutlined },
  { key: "facilities", label: "施設詳細", Icon: BuildOutlined },
  { key: "compare", label: "比較", Icon: SwapOutlined },
  { key: "solutions", label: "ソリューション・対策", Icon: BulbOutlined },
];

export type AreaManagerSummaryDashboardProps = {
  scopedRosterArea: FacilityRoster27Area;
  hlSurveyTable?: HlSurveyLoadedTable | null;
  hlSurveyTablePrevious?: HlSurveyLoadedTable | null;
  staffSurveyTable?: HlSurveyLoadedTable | null;
  staffSurveyTablePrevious?: HlSurveyLoadedTable | null;
  hlSurveyWarnings?: string[];
};

export function AreaManagerSummaryDashboard({
  scopedRosterArea,
  hlSurveyTable = null,
  hlSurveyTablePrevious = null,
  staffSurveyTable = null,
  staffSurveyTablePrevious = null,
  hlSurveyWarnings = [],
}: AreaManagerSummaryDashboardProps) {
  const [activeTab, setActiveTab] = useState<AreaMgrTabKey>("summary");
  const thresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);
  const allAreas = facilityRoster27.areas;

  const regionFilterOptions = useMemo(
    () => [{ value: scopedRosterArea.areaNameJa, label: scopedRosterArea.areaNameJa }],
    [scopedRosterArea],
  );

  const hlScoped = useMemo(() => {
    if (hlSurveyTable === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterArea(hlSurveyTable, scopedRosterArea, allAreas);
  }, [hlSurveyTable, scopedRosterArea, allAreas]);

  const hlScopedPrevious = useMemo(() => {
    if (hlSurveyTablePrevious === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterArea(hlSurveyTablePrevious, scopedRosterArea, allAreas);
  }, [hlSurveyTablePrevious, scopedRosterArea, allAreas]);

  const staffScoped = useMemo(() => {
    if (staffSurveyTable === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterArea(staffSurveyTable, scopedRosterArea, allAreas);
  }, [staffSurveyTable, scopedRosterArea, allAreas]);

  const staffScopedPrevious = useMemo(() => {
    if (staffSurveyTablePrevious === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterArea(staffSurveyTablePrevious, scopedRosterArea, allAreas);
  }, [staffSurveyTablePrevious, scopedRosterArea, allAreas]);

  const fullAreaMgrRows = useMemo(() => {
    if (hlSurveyTable === null) {
      return [];
    }
    return buildHlAreaPerformanceTableRows(
      hlSurveyTable.rows,
      hlSurveyTable.columnKeys,
      hlSurveyTable.columnTitles,
      allAreas,
    );
  }, [hlSurveyTable, allAreas]);

  const scopedAreaMgrRows = useMemo(
    () => fullAreaMgrRows.filter((r) => r.areaNameJa === scopedRosterArea.areaNameJa),
    [fullAreaMgrRows, scopedRosterArea.areaNameJa],
  );

  return (
    <div className={`AreaManagerSummaryDashboard ${styles.root}`}>
      {hlSurveyWarnings.length > 0 ? (
        <Alert style={{ marginBottom: 16 }} type="warning" showIcon message={hlSurveyWarnings.join(" ")} />
      ) : null}

      <nav className={styles.tabBar} aria-label="エリアダッシュボード" role="tablist">
        {AREA_MANAGER_DASH_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`${styles.tabButton} ${isActive ? styles.tabButtonActive : ""}`}
              onClick={() => {
                setActiveTab(tab.key);
              }}
            >
              <span className={styles.tabIcon} aria-hidden>
                <Icon />
              </span>
              {tab.label}
            </button>
          );
        })}
      </nav>

      {activeTab === "summary" ? (
        <div className={styles.tabBody} data-tab="summary">
          <div className={styles.summaryStack}>
            {hlScoped !== null ? (
              <DivisionHlKpiCards
                hlTable={hlScoped}
                hlTablePrevious={hlScopedPrevious}
                thresholds={thresholds}
                regionFilterOptions={regionFilterOptions}
                hideHeaderRegionFilter
                hlInsightScopedRosterArea={scopedRosterArea}
              />
            ) : (
              <Empty description="HLアンケートのデータが読み込めません。" />
            )}
            {staffScoped !== null ? (
              <DivisionStaffKpiCards
                staffTable={staffScoped}
                staffTablePrevious={staffScopedPrevious}
                staffInsightSourceTable={staffSurveyTable}
                thresholds={thresholds}
                regionFilterOptions={regionFilterOptions}
                hideHeaderRegionFilter
                staffInsightScopedRosterArea={scopedRosterArea}
              />
            ) : (
              <Empty description="施設スタッフアンケートのデータが読み込めません。" />
            )}
            {hlScoped !== null || staffScoped !== null ? (
              <DivisionCompanyIssuesSplitPanel
                hlTable={hlScoped}
                staffTable={staffScoped}
                thresholds={thresholds}
              />
            ) : null}
            {hlScoped !== null ? (
              <AreaManagerHlHomeleadIndicatorTable
                hlTable={hlScoped}
                scopedRosterArea={scopedRosterArea}
                areas={allAreas}
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {activeTab === "facilities" ? (
        <div className={styles.tabBody} data-tab="facilities">
          <div className={styles.summaryStack}>
            {hlScoped !== null ? (
              scopedAreaMgrRows.length > 0 ? (
                <DivisionAreaMgrPanel
                  hlTable={hlScoped}
                  areaRows={scopedAreaMgrRows}
                  staffTable={staffScoped}
                  benchmarkHlTable={hlSurveyTable}
                  benchmarkStaffTable={staffSurveyTable}
                  benchmarkHlAreaRows={fullAreaMgrRows}
                  onOpenIndividualResponses={() => {
                    setActiveTab("solutions");
                  }}
                />
              ) : (
                <Empty description="このエリアのHL集計を表示できません。" />
              )
            ) : (
              <Empty description="HLアンケートのデータが読み込めません。" />
            )}
          </div>
        </div>
      ) : null}

      {activeTab === "compare" ? (
        <div className={styles.tabBody} data-tab="compare">
          <div className={styles.summaryStack}>
            {hlScoped !== null ? (
              scopedAreaMgrRows.length > 0 ? (
                <AreaManagerFacilityComparePanel
                  hlTable={hlScoped}
                  staffTable={staffSurveyTable !== null ? staffSurveyTable : staffScoped}
                  benchmarkHlTable={hlSurveyTable}
                  benchmarkStaffTable={staffSurveyTable}
                  benchmarkHlAreaRows={fullAreaMgrRows}
                  scopedRosterArea={scopedRosterArea}
                  allRosterAreas={allAreas}
                  areaRows={scopedAreaMgrRows}
                />
              ) : (
                <Empty description="このエリアのHL集計を表示できません。" />
              )
            ) : (
              <Empty description="HLアンケートのデータが読み込めません。" />
            )}
          </div>
        </div>
      ) : null}

      {activeTab === "solutions" ? (
        <div className={styles.tabBody} data-tab="solutions">
          <AreaManagerSolutionsPanel scopedRosterArea={scopedRosterArea} />
        </div>
      ) : null}
    </div>
  );
}

"use client";

import {
  BarChartOutlined,
  BulbOutlined,
  EnvironmentOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import { Alert, Empty } from "antd";
import { useCallback, useMemo, useState } from "react";

import { buildHlAreaPerformanceTableRows } from "@/features/hl-surveys/lib/hl-area-performance-table";
import { useSurveyIndicatorThresholdsStore } from "@/features/hl-surveys/stores/survey-indicator-thresholds-store";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";
import { getFacilityRosterAreaFilterOptions, facilityRoster27 } from "@/features/facilities";

import { DivisionAiChatBubble } from "./division-ai-chat-bubble";
import { DivisionAreaMgrPanel } from "./division-area-mgr-panel";
import { DivisionAreaPerformanceTable } from "./division-area-performance-table";
import { DivisionCompanyIssuesSplitPanel } from "./division-company-issues-split-panel";
import { DivisionCompanySolutionsPanel } from "./division-company-solutions-panel";
import { DivisionHlComparePanel } from "./division-hl-compare-panel";
import { DivisionHlKpiCards } from "./division-hl-kpi-cards";
import { DivisionStaffKpiCards } from "./division-staff-kpi-cards";
import styles from "./division-company-summary-dashboard.module.scss";

type DivisionDashTabKey = "summary" | "area_mgr" | "compare" | "solutions";

const DIVISION_DASH_TABS: readonly {
  key: DivisionDashTabKey;
  label: string;
  Icon: typeof BarChartOutlined;
}[] = [
  { key: "summary", label: "全社サマリー", Icon: BarChartOutlined },
  { key: "area_mgr", label: "エリア詳細(MGR用)", Icon: EnvironmentOutlined },
  { key: "compare", label: "カスタム比較", Icon: SwapOutlined },
  { key: "solutions", label: "ソリューション・対策", Icon: BulbOutlined },
];

export type DivisionCompanySummaryDashboardProps = {
  hlSurveyTable?: HlSurveyLoadedTable | null;
  /** Prior HL batch (second-newest done document) for period-over-period eval badges. */
  hlSurveyTablePrevious?: HlSurveyLoadedTable | null;
  staffSurveyTable?: HlSurveyLoadedTable | null;
  /** Prior staff survey batch for period-over-period theme badges and card footers. */
  staffSurveyTablePrevious?: HlSurveyLoadedTable | null;
  hlSurveyWarnings?: string[];
};

export function DivisionCompanySummaryDashboard({
  hlSurveyTable = null,
  hlSurveyTablePrevious = null,
  staffSurveyTable = null,
  staffSurveyTablePrevious = null,
  hlSurveyWarnings = [],
}: DivisionCompanySummaryDashboardProps) {
  const [activeTab, setActiveTab] = useState<DivisionDashTabKey>("summary");
  /** Last エリア名 chosen from a summary link; applied on next `DivisionAreaMgrPanel` mount via `key`. */
  const [mgrLinkTargetAreaNameJa, setMgrLinkTargetAreaNameJa] = useState<string | null>(null);
  const [mgrAreaPanelMountKey, setMgrAreaPanelMountKey] = useState(0);
  const thresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);
  const regionFilterOptions = useMemo(() => getFacilityRosterAreaFilterOptions(), []);
  const areaMgrRows = useMemo(() => {
    if (hlSurveyTable === null) {
      return [];
    }
    return buildHlAreaPerformanceTableRows(
      hlSurveyTable.rows,
      hlSurveyTable.columnKeys,
      hlSurveyTable.columnTitles,
      facilityRoster27.areas,
    );
  }, [hlSurveyTable]);

  const navigateSummaryToAreaMgrTab = useCallback((areaNameJa: string) => {
    setMgrLinkTargetAreaNameJa(areaNameJa);
    setMgrAreaPanelMountKey((k) => k + 1);
    setActiveTab("area_mgr");
  }, []);

  return (
    <div className={`DivisionCompanySummaryDashboard ${styles.root}`}>
      {hlSurveyWarnings.length > 0 ? (
        <Alert style={{ marginBottom: 16 }} type="warning" showIcon message={hlSurveyWarnings.join(" ")} />
      ) : null}

      <nav className={styles.tabBar} aria-label="ダッシュボード" role="tablist">
        {DIVISION_DASH_TABS.map((tab) => {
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
                if (tab.key !== "area_mgr") {
                  setMgrLinkTargetAreaNameJa(null);
                }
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
            {hlSurveyTable != null ? (
              <DivisionHlKpiCards
                hlTable={hlSurveyTable}
                hlTablePrevious={hlSurveyTablePrevious}
                thresholds={thresholds}
                regionFilterOptions={regionFilterOptions}
                onDivisionAreaNameNavigateToMgrTab={navigateSummaryToAreaMgrTab}
              />
            ) : (
              <Empty description="HLアンケートのデータが読み込めません。" />
            )}
            {staffSurveyTable != null ? (
              <DivisionStaffKpiCards
                staffTable={staffSurveyTable}
                staffTablePrevious={staffSurveyTablePrevious}
                thresholds={thresholds}
                regionFilterOptions={regionFilterOptions}
                onDivisionAreaNameNavigateToMgrTab={navigateSummaryToAreaMgrTab}
              />
            ) : (
              <Empty description="施設スタッフアンケートのデータが読み込めません。" />
            )}
            {hlSurveyTable != null || staffSurveyTable != null ? (
              <DivisionCompanyIssuesSplitPanel
                hlTable={hlSurveyTable}
                staffTable={staffSurveyTable}
                thresholds={thresholds}
              />
            ) : null}
            {hlSurveyTable != null ? (
              <DivisionAreaPerformanceTable
                hlTable={hlSurveyTable}
                areas={facilityRoster27.areas}
                thresholds={thresholds}
                onAreaNameNavigateToMgrTab={navigateSummaryToAreaMgrTab}
              />
            ) : null}
          </div>
        </div>
      ) : null}
      {activeTab === "area_mgr" ? (
        <div className={styles.tabBody} data-tab="area_mgr">
          <div className={styles.summaryStack}>
            {hlSurveyTable != null ? (
              areaMgrRows.length > 0 ? (
                <DivisionAreaMgrPanel
                  key={`division-area-mgr-${String(mgrAreaPanelMountKey)}`}
                  hlTable={hlSurveyTable}
                  areaRows={areaMgrRows}
                  staffTable={staffSurveyTable}
                  initialAreaNameFromSummaryLink={mgrLinkTargetAreaNameJa}
                  onOpenIndividualResponses={() => {
                    setActiveTab("solutions");
                  }}
                />
              ) : (
                <Empty description="エリア別のHLデータを表示できません。" />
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
            {hlSurveyTable != null ? (
              <DivisionHlComparePanel
                hlTable={hlSurveyTable}
                staffSurveyTable={staffSurveyTable}
                areaRows={areaMgrRows}
              />
            ) : (
              <Empty description="HLアンケートのデータが読み込めません。" />
            )}
          </div>
        </div>
      ) : null}
      {activeTab === "solutions" ? (
        <div className={styles.tabBody} data-tab="solutions">
          <div className={styles.summaryStack}>
            <DivisionCompanySolutionsPanel />
          </div>
        </div>
      ) : null}
      <DivisionAiChatBubble />
    </div>
  );
}

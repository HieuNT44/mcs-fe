"use client";

import { BarChartOutlined, BulbOutlined, SwapOutlined } from "@ant-design/icons";
import { Alert, Empty, Select } from "antd";
import { useMemo, useState } from "react";

import type { HomuchoRosterBinding } from "@/features/facilities";
import { facilityRoster27 } from "@/features/facilities";
import {
  sliceHlSurveyLoadedTableByRosterArea,
  sliceHlSurveyLoadedTableByRosterFacility,
} from "@/features/hl-surveys/lib/hl-area-performance-table";
import { buildStaffAreaThemeTableRows } from "@/features/hl-surveys/lib/staff-area-theme-table";
import { encodeHlFacilityCompareSelection } from "@/features/hl-surveys/lib/hl-custom-compare-series";
import { useSurveyIndicatorThresholdsStore } from "@/features/hl-surveys/stores/survey-indicator-thresholds-store";
import type { HlSurveyLoadedTable } from "@/features/hl-surveys/types";

import { AreaManagerFacilityComparePanel } from "./area-manager-facility-compare-panel";
import { AreaManagerSolutionsPanel } from "./area-manager-solutions-panel";
import { DivisionCompanyIssuesSplitPanel } from "./division-company-issues-split-panel";
import { DivisionStaffKpiCards } from "./division-staff-kpi-cards";
import styles from "./division-company-summary-dashboard.module.scss";

type HomuchoTabKey = "overview" | "compare" | "solutions";

const HOMUCHO_DASH_TABS: readonly {
  key: HomuchoTabKey;
  label: string;
  Icon: typeof BarChartOutlined;
}[] = [
  { key: "overview", label: "施設スタッフ・総括", Icon: BarChartOutlined },
  { key: "compare", label: "比較", Icon: SwapOutlined },
  { key: "solutions", label: "ソリューション・対策", Icon: BulbOutlined },
];

export type HomuchoSummaryDashboardProps = {
  homuchoBindings: readonly HomuchoRosterBinding[];
  hlSurveyTable?: HlSurveyLoadedTable | null;
  staffSurveyTable?: HlSurveyLoadedTable | null;
  staffSurveyTablePrevious?: HlSurveyLoadedTable | null;
  hlSurveyWarnings?: string[];
};

export function HomuchoSummaryDashboard({
  homuchoBindings,
  hlSurveyTable = null,
  staffSurveyTable = null,
  staffSurveyTablePrevious = null,
  hlSurveyWarnings = [],
}: HomuchoSummaryDashboardProps) {
  const [activeTab, setActiveTab] = useState<HomuchoTabKey>("overview");
  const [bindingIndex, setBindingIndex] = useState(0);
  const thresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);
  const allAreas = facilityRoster27.areas;

  const activeBinding = homuchoBindings[bindingIndex] ?? homuchoBindings[0];
  const rosterArea = activeBinding?.rosterArea ?? null;
  const rosterFacility = activeBinding?.rosterFacility ?? null;

  const regionFilterOptions = useMemo(() => {
    if (rosterArea === null || rosterFacility === null) {
      return [];
    }
    return [
      {
        value: rosterArea.areaNameJa,
        label: `${rosterFacility.facilityName}（${rosterArea.areaNameJa}）`,
      },
    ];
  }, [rosterArea, rosterFacility]);

  const staffAreaScoped = useMemo(() => {
    if (staffSurveyTable === null || rosterArea === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterArea(staffSurveyTable, rosterArea, allAreas);
  }, [staffSurveyTable, rosterArea, allAreas]);

  const staffFacilityScoped = useMemo(() => {
    if (staffSurveyTable === null || rosterArea === null || rosterFacility === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterFacility(
      staffSurveyTable,
      rosterArea,
      rosterFacility,
      allAreas,
    );
  }, [staffSurveyTable, rosterArea, rosterFacility, allAreas]);

  const staffFacilityScopedPrevious = useMemo(() => {
    if (staffSurveyTablePrevious === null || rosterArea === null || rosterFacility === null) {
      return null;
    }
    return sliceHlSurveyLoadedTableByRosterFacility(
      staffSurveyTablePrevious,
      rosterArea,
      rosterFacility,
      allAreas,
    );
  }, [staffSurveyTablePrevious, rosterArea, rosterFacility, allAreas]);

  const defaultFacilityCompareSelection = useMemo(() => {
    if (rosterArea === null || rosterFacility === null) {
      return null;
    }
    return encodeHlFacilityCompareSelection(rosterArea.areaNameJa, rosterFacility.facilityName);
  }, [rosterArea, rosterFacility]);

  const fullStaffAreaRows = useMemo(() => {
    if (staffSurveyTable === null) {
      return [];
    }
    return buildStaffAreaThemeTableRows(
      staffSurveyTable.rows,
      staffSurveyTable.columnKeys,
      staffSurveyTable.columnTitles,
      allAreas,
    );
  }, [staffSurveyTable, allAreas]);

  if (homuchoBindings.length === 0 || activeBinding === undefined || rosterArea === null || rosterFacility === null) {
    return (
      <div className={`HomuchoSummaryDashboard ${styles.root}`}>
        <Empty description="施設マスタに紐づく facilityIds がありません。" />
      </div>
    );
  }

  return (
    <div className={`HomuchoSummaryDashboard ${styles.root}`}>
      {hlSurveyWarnings.length > 0 ? (
        <Alert style={{ marginBottom: 16 }} type="warning" showIcon message={hlSurveyWarnings.join(" ")} />
      ) : null}

      {homuchoBindings.length > 1 ? (
        <div style={{ marginBottom: 16, maxWidth: 480 }}>
          <span style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>担当施設</span>
          <Select
            aria-label="担当施設"
            style={{ width: "100%" }}
            value={bindingIndex}
            options={homuchoBindings.map((b, i) => ({
              value: i,
              label: `${b.rosterFacility.facilityName}（${b.rosterArea.areaNameJa}）`,
            }))}
            onChange={(v) => {
              setBindingIndex(typeof v === "number" ? v : Number(v));
            }}
          />
        </div>
      ) : null}

      <nav className={styles.tabBar} aria-label="施設ダッシュボード" role="tablist">
        {HOMUCHO_DASH_TABS.map((tab) => {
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

      {activeTab === "overview" ? (
        <div className={styles.tabBody} data-tab="overview">
          <div className={styles.summaryStack}>
            {staffFacilityScoped !== null ? (
              <DivisionStaffKpiCards
                staffTable={staffFacilityScoped}
                staffTablePrevious={staffFacilityScopedPrevious}
                staffInsightSourceTable={staffFacilityScoped}
                thresholds={thresholds}
                regionFilterOptions={regionFilterOptions}
                hideHeaderRegionFilter
                staffInsightScopedRosterArea={rosterArea}
                staffInsightAnonymousEmployees
              />
            ) : (
              <Empty description="施設スタッフアンケートのデータが読み込めません。" />
            )}
            {staffAreaScoped !== null || staffFacilityScoped !== null ? (
              <DivisionCompanyIssuesSplitPanel
                staffTableLeft={staffAreaScoped}
                staffTable={staffFacilityScoped}
                thresholds={thresholds}
                cardTitle="トップ5課題"
                leftPanelTitle="所属エリア全体で見られる課題（テーマ平均）"
                rightPanelTitle="当施設のスタッフに関する課題"
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {activeTab === "compare" ? (
        <div className={styles.tabBody} data-tab="compare">
          <div className={styles.summaryStack}>
            {staffSurveyTable !== null && fullStaffAreaRows.length > 0 ? (
              <AreaManagerFacilityComparePanel
                key={`${rosterFacility.facilityName}-compare`}
                staffTable={staffSurveyTable}
                benchmarkStaffTable={staffSurveyTable}
                benchmarkStaffAreaRows={fullStaffAreaRows}
                scopedRosterArea={rosterArea}
                allRosterAreas={allAreas}
                defaultPrimarySelection={defaultFacilityCompareSelection}
                hideHlCompareSection
                staffThemeCompare
                facilityPickerScope="all"
              />
            ) : (
              <Empty description="施設スタッフアンケートのデータが読み込めないため、比較グラフを表示できません。" />
            )}
          </div>
        </div>
      ) : null}

      {activeTab === "solutions" ? (
        <div className={styles.tabBody} data-tab="solutions">
          <AreaManagerSolutionsPanel
            scopedRosterArea={rosterArea}
            companyFacilityFocus={rosterFacility.index}
            homuchoFacilitySolutions={{
              facility: rosterFacility,
              areaNameJa: rosterArea.areaNameJa,
              staffFacilityTable: staffFacilityScoped,
              staffAreaTable: staffAreaScoped,
              thresholds,
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

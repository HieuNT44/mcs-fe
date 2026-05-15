"use client";

import { Empty, Select, Typography } from "antd";
import { useMemo, useState } from "react";

import { facilityRoster27 } from "@/features/facilities";

import { AreaManagerSolutionsPanel } from "./area-manager-solutions-panel";

import styles from "./division-company-solutions-panel.module.scss";

const FACILITY_VALUE_AREA = "area";

export function DivisionCompanySolutionsPanel() {
  const areas = facilityRoster27.areas;
  const [areaPick, setAreaPick] = useState<string | null>(null);
  const [facilityKey, setFacilityKey] = useState<string>(FACILITY_VALUE_AREA);

  const selectedArea = useMemo(() => {
    if (areas.length === 0) {
      return null;
    }
    if (areaPick !== null) {
      const found = areas.find((a) => a.areaNameJa === areaPick);
      if (found !== undefined) {
        return found;
      }
    }
    return areas[0] ?? null;
  }, [areas, areaPick]);

  if (selectedArea === null) {
    return (
      <div className={`DivisionCompanySolutionsPanel ${styles.root}`}>
        <Empty description="エリアマスタにデータがありません。" />
      </div>
    );
  }

  return (
    <div className={`DivisionCompanySolutionsPanel ${styles.root}`}>
      <div className={styles.filterRow}>
        <div className={styles.filterField}>
          <Typography.Text type="secondary" className={styles.filterLabel}>
            エリアを選択（全社）
          </Typography.Text>
          <Select
            aria-label="エリアを選択"
            className={styles.filterSelect}
            value={selectedArea.areaNameJa}
            onChange={(name: string) => {
              setAreaPick(name);
              setFacilityKey(FACILITY_VALUE_AREA);
            }}
            options={areas.map((a) => ({
              value: a.areaNameJa,
              label: `${a.areaNameJa}（${String(a.facilities.length)}施設）`,
            }))}
          />
        </div>
        <div className={styles.filterField}>
          <Typography.Text type="secondary" className={styles.filterLabel}>
            施設を選択（任意・エリア確定後）
          </Typography.Text>
          <Select
            aria-label="施設を選択"
            className={styles.filterSelect}
            value={facilityKey}
            onChange={(v: string) => {
              setFacilityKey(v);
            }}
            options={[
              {
                value: FACILITY_VALUE_AREA,
                label: "エリア全体（集約）",
              },
              ...selectedArea.facilities.map((f) => ({
                value: String(f.index),
                label: `${f.facilityName}（#${String(f.index)}）`,
              })),
            ]}
          />
        </div>
      </div>
      <AreaManagerSolutionsPanel
        key={`${selectedArea.areaNameJa}-${facilityKey}`}
        scopedRosterArea={selectedArea}
        companyFacilityFocus={
          facilityKey === FACILITY_VALUE_AREA
            ? "area"
            : Number.isFinite(Number(facilityKey))
              ? Number(facilityKey)
              : "area"
        }
      />
    </div>
  );
}

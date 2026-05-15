"use client";

import { SearchOutlined } from "@ant-design/icons";
import { Card, Input, Typography } from "antd";
import { useMemo, useState } from "react";

import type { FacilityRoster27Area, FacilityRoster27Facility } from "../types/facility-roster-27";

import styles from "./company-facility-roster-table.module.scss";

type CompanyFacilityRosterTableProps = {
  areas: readonly FacilityRoster27Area[];
};

function normalizeSearch(raw: string): string {
  return raw.trim().toLowerCase();
}

function textMatches(haystack: string, needle: string): boolean {
  if (needle === "") {
    return true;
  }
  return haystack.toLowerCase().includes(needle);
}

function filterRosterAreas(areas: readonly FacilityRoster27Area[], rawQuery: string): FacilityRoster27Area[] {
  const needle = normalizeSearch(rawQuery);
  if (needle === "") {
    return areas.map((a) => ({ ...a, facilities: [...a.facilities] }));
  }
  const out: FacilityRoster27Area[] = [];
  for (const area of areas) {
    if (
      textMatches(area.areaNameJa, needle) ||
      textMatches(area.sectionTitle, needle) ||
      textMatches(area.areaManager, needle)
    ) {
      out.push({ ...area, facilities: [...area.facilities] });
      continue;
    }
    const facilities = area.facilities.filter(
      (f) =>
        textMatches(f.facilityName, needle) ||
        textMatches(f.homeLeader, needle) ||
        textMatches(f.deputy, needle),
    );
    if (facilities.length > 0) {
      out.push({ ...area, facilities });
    }
  }
  return out;
}

function displayHomeLeader(f: FacilityRoster27Facility): string {
  if (f.homeLeader !== "—") {
    return f.homeLeader;
  }
  if (f.deputy !== "—") {
    return `副：${f.deputy}`;
  }
  return "—";
}

export function CompanyFacilityRosterTable({ areas }: CompanyFacilityRosterTableProps) {
  const [search, setSearch] = useState("");
  const filteredAreas = useMemo(() => filterRosterAreas(areas, search), [areas, search]);

  return (
    <div className="CompanyFacilityRosterTable">
      <Card>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          エリア別事業所一覧
        </Typography.Title>
        <div className={styles.searchRow}>
          <Input
            allowClear
            prefix={<SearchOutlined aria-hidden />}
            placeholder="事業所名・エリア名・施設長・エリア担当で検索"
            aria-label="事業所名・エリア名・施設長・エリア担当で検索"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            className={styles.searchInput}
          />
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.groupHeader} colSpan={3} scope="colgroup">
                  エリア
                </th>
                <th className={styles.groupHeader} colSpan={3} scope="colgroup">
                  事業所
                </th>
              </tr>
              <tr>
                <th scope="col">エリア名</th>
                <th scope="col">エリア担当（MG）</th>
                <th scope="col">エリア内事業所数</th>
                <th scope="col">事業所名</th>
                <th scope="col">施設長（HL）</th>
                <th scope="col">事業所人員</th>
              </tr>
            </thead>
            <tbody>
              {filteredAreas.length === 0 ? (
                <tr>
                  <td className={styles.emptyCell} colSpan={6}>
                    該当する事業所がありません。
                  </td>
                </tr>
              ) : (
                filteredAreas.flatMap((area) => {
                  const n = area.facilities.length;
                  return area.facilities.map((f, i) => (
                    <tr key={`${area.areaNameJa}-${String(f.index)}-${String(i)}`}>
                      {i === 0 ? (
                        <>
                          <td className={styles.areaCell} rowSpan={n}>
                            <span>{area.areaNameJa}</span>
                            <span className={styles.typeBadge}>{area.sectionTitle}</span>
                          </td>
                          <td className={styles.areaCell} rowSpan={n}>
                            {area.areaManager}
                          </td>
                          <td className={styles.countCell} rowSpan={n}>
                            {n}
                            {area.facilityCountDeclared !== n ? (
                              <span className={styles.typeBadge}>申告：{area.facilityCountDeclared}</span>
                            ) : null}
                          </td>
                        </>
                      ) : null}
                      <td className={styles.facilityCell}>
                        {f.facilityName}
                        <span className={styles.typeBadge}>{f.facilityType}</span>
                      </td>
                      <td className={styles.leaderCell}>{displayHomeLeader(f)}</td>
                      <td className={styles.memberCell}>—</td>
                    </tr>
                  ));
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

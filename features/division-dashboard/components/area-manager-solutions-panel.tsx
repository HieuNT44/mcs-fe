"use client";

import {
  BulbOutlined,
  FileSearchOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Card, Col, Empty, Input, Row, Select, Tabs, Typography } from "antd";
import { useCallback, useMemo, useState } from "react";

import type { FacilityRoster27Area, FacilityRoster27Facility } from "@/features/facilities";
import {
  buildAreaManagerSolutionsMockBundle,
  buildAreaManagerSolutionsMockBundleForArea,
  type AreaManagerMockBestPractice,
  type AreaManagerMockPeerModel,
} from "../lib/area-manager-solutions-mock";
import {
  buildHomuchoFacilitySolutionsBundle,
  type HomuchoFacilitySolutionsInput,
} from "../lib/homucho-facility-solutions";

import { SolutionIssueCard } from "./solution-issue-card";
import { SolutionScopeInsights } from "./solution-scope-insights";

import styles from "./area-manager-solutions-panel.module.scss";

export type AreaManagerSolutionsPanelProps = {
  scopedRosterArea: FacilityRoster27Area;
  /**
   * Company HQ: parent selects エリア then either エリア全体 (`"area"`) or a facility by roster `index`.
   * When omitted, area manager uses the internal 施設 select (defaults to the first facility in the area).
   */
  companyFacilityFocus?: "area" | number;
  /** Homelead: issues and countermeasures for the managed facility (staff survey themes). */
  homuchoFacilitySolutions?: HomuchoFacilitySolutionsInput;
};

function normalizeQuery(q: string): readonly string[] {
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
}

function peerMatchesQuery(model: AreaManagerMockPeerModel, tokens: readonly string[]): boolean {
  if (tokens.length === 0) {
    return true;
  }
  const hay = model.searchBlob.toLowerCase();
  return tokens.every((t) => hay.includes(t));
}

export function AreaManagerSolutionsPanel({
  scopedRosterArea,
  companyFacilityFocus,
  homuchoFacilitySolutions,
}: AreaManagerSolutionsPanelProps) {
  const facilities = scopedRosterArea.facilities;
  const isCompanyControlled = companyFacilityFocus !== undefined;
  const isAreaScope = isCompanyControlled && companyFacilityFocus === "area";
  const [facilityPick, setFacilityPick] = useState<number | null>(null);
  const [peerSearch, setPeerSearch] = useState("");

  const facilityIndex = useMemo(() => {
    if (isCompanyControlled) {
      if (isAreaScope) {
        return null;
      }
      const idx = companyFacilityFocus;
      if (typeof idx !== "number" || !facilities.some((f) => f.index === idx)) {
        return null;
      }
      return idx;
    }
    if (facilities.length === 0) {
      return null;
    }
    if (facilityPick !== null && facilities.some((f) => f.index === facilityPick)) {
      return facilityPick;
    }
    const first = facilities[0];
    return first !== undefined ? first.index : null;
  }, [companyFacilityFocus, facilities, facilityPick, isAreaScope, isCompanyControlled]);

  const selectedFacility = useMemo((): FacilityRoster27Facility | null => {
    if (facilityIndex === null) {
      return null;
    }
    return facilities.find((f) => f.index === facilityIndex) ?? null;
  }, [facilities, facilityIndex]);

  const mockBundle = useMemo(() => {
    if (homuchoFacilitySolutions !== undefined) {
      return buildHomuchoFacilitySolutionsBundle(homuchoFacilitySolutions);
    }
    if (isAreaScope) {
      return buildAreaManagerSolutionsMockBundleForArea(
        scopedRosterArea.areaNameJa,
        facilities.length,
      );
    }
    if (selectedFacility === null) {
      return null;
    }
    return buildAreaManagerSolutionsMockBundle(scopedRosterArea.areaNameJa, selectedFacility);
  }, [
    facilities.length,
    homuchoFacilitySolutions,
    isAreaScope,
    scopedRosterArea.areaNameJa,
    selectedFacility,
  ]);

  const issueTitleById = useMemo(() => {
    const map = new Map<string, string>();
    if (mockBundle === null) {
      return map;
    }
    for (const issue of mockBundle.issues) {
      map.set(issue.id, issue.titleJa);
    }
    return map;
  }, [mockBundle]);

  const filteredPeers = useMemo(() => {
    if (mockBundle === null) {
      return [];
    }
    const tokens = normalizeQuery(peerSearch);
    return mockBundle.peerModels.filter((m) => peerMatchesQuery(m, tokens));
  }, [mockBundle, peerSearch]);

  const renderBestPracticeCard = useCallback(
    (bp: AreaManagerMockBestPractice) => {
      const linked = bp.addressesIssueIds
        .map((id) => issueTitleById.get(id))
        .filter((t): t is string => t !== undefined);
      return (
        <article key={bp.id} className={styles.bpCard}>
          <Typography.Text strong className={styles.bpTitle}>
            {bp.titleJa}
          </Typography.Text>
          <p className={styles.bpSummary}>{bp.summaryJa}</p>
          <div className={styles.bpMeta}>
            <span className={styles.bpEvidence}>{bp.evidenceLabel}</span>
            {linked.length > 0 ? (
              <span className={styles.bpLinked}>関連課題: {linked.join(" · ")}</span>
            ) : null}
          </div>
        </article>
      );
    },
    [issueTitleById],
  );

  if (facilities.length === 0) {
    return (
      <div className={`AreaManagerSolutionsPanel ${styles.root}`}>
        <Empty description="このエリアに施設データがありません。" />
      </div>
    );
  }

  const canShowIssueGrid = mockBundle !== null && (isAreaScope || selectedFacility !== null);

  return (
    <div className={`AreaManagerSolutionsPanel ${styles.root}`}>
      {!isCompanyControlled ? (
        <div className={styles.toolbar}>
          <Typography.Text type="secondary" className={styles.toolbarLabel}>
            施設を選択
          </Typography.Text>
          <Select
            aria-label="施設を選択"
            className={styles.toolbarSelect}
            value={facilityIndex === null ? undefined : facilityIndex}
            onChange={(v: number) => {
              setFacilityPick(v);
              setPeerSearch("");
            }}
            options={facilities.map((f) => ({
              value: f.index,
              label: `${f.facilityName}（#${String(f.index)}）`,
            }))}
          />
        </div>
      ) : null}

      {!isCompanyControlled && !canShowIssueGrid ? <Empty description="施設を選択してください。" /> : null}
      {canShowIssueGrid && mockBundle !== null ? (
        <Row gutter={[20, 20]} className={styles.split}>
          <Col xs={24} lg={9}>
            <Card className={styles.leftPane} size="small">
              <div className={styles.scopeHead}>
                <Typography.Title level={4} className={styles.scopeName}>
                  {mockBundle.scopeNameJa}
                </Typography.Title>
                <Typography.Text type="secondary" className={styles.scopeMeta}>
                  {mockBundle.scopeMetaJa}
                </Typography.Text>
              </div>

              <section className={styles.scopeSection} aria-labelledby="solutions-issues-heading">
                <Typography.Text
                  id="solutions-issues-heading"
                  className={styles.scopeSectionTitle}
                >
                  <WarningOutlined className={styles.scopeSectionIcon} aria-hidden />
                  現在の課題
                </Typography.Text>
                <ul className={styles.issueList}>
                  {mockBundle.issues.map((issue) => (
                    <SolutionIssueCard key={issue.id} issue={issue} />
                  ))}
                </ul>
              </section>

              <SolutionScopeInsights bundle={mockBundle} />
            </Card>
          </Col>
          <Col xs={24} lg={15}>
            <Card
              size="small"
              className={styles.rightPane}
              title={
                <span className={styles.cardTitleRow}>
                  <BulbOutlined className={styles.cardTitleIconMeasures} aria-hidden />
                  <span>対策・参照</span>
                </span>
              }
            >
              <Tabs
                className={styles.solutionsTabs}
                items={[
                  {
                    key: "data",
                    label: (
                      <span className={styles.tabLabel}>
                        <BulbOutlined aria-hidden />
                        ベストプラクティス
                      </span>
                    ),
                    children: (
                      <div className={styles.bpList}>
                        {mockBundle.bestPractices.map(renderBestPracticeCard)}
                      </div>
                    ),
                  },
                  {
                    key: "search",
                    label: (
                      <span className={styles.tabLabel}>
                        <FileSearchOutlined aria-hidden />
                        事例検索
                      </span>
                    ),
                    children: (
                      <>
                        <div className={styles.searchBar}>
                          <Input
                            allowClear
                            placeholder="キーワード（例: 申し送り、HL、関東）"
                            value={peerSearch}
                            onChange={(e) => {
                              setPeerSearch(e.target.value);
                            }}
                          />
                        </div>
                        {filteredPeers.length === 0 ? (
                          <p className={styles.emptyHint}>
                            該当するモック事例がありません。キーワードを変えてください。
                          </p>
                        ) : (
                          <div className={styles.peerList}>
                            {filteredPeers.map((m) => (
                              <article key={m.id} className={styles.peerCard}>
                                <p className={styles.peerHead}>{m.facilityNameJa}</p>
                                <p className={styles.peerSub}>
                                  {m.areaNameJa} · {m.themeJa}
                                </p>
                                <p className={styles.peerOutcome}>{m.outcomeJa}</p>
                              </article>
                            ))}
                          </div>
                        )}
                      </>
                    ),
                  },
                ]}
              />
            </Card>
          </Col>
        </Row>
      ) : null}
    </div>
  );
}

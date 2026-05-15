"use client";

import { Card, Collapse, InputNumber, Table, Tabs, Tag, Typography } from "antd";
import type { CollapseProps } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useMemo } from "react";

import {
  HL_SURVEY_QUESTION_GROUP_DEFS,
  getHlSurveyQuestionTooltipJa,
} from "../lib/hl-survey-detail-question-tooltips-ja";
import {
  HL_SETTINGS_ROWS_JA,
  STAFF_SURVEY_BEST_PRACTICE_JA,
  STAFF_SURVEY_SETTINGS_THEME_ROWS,
} from "../lib/survey-indicator-threshold-settings-ja";
import {
  normalizeSurveyIndicatorThresholdsV1,
  type SurveyIndicatorThresholdsV1,
} from "../lib/survey-indicator-thresholds-schema";
import {
  STAFF_FACILITY_THEME_DEFS,
  getStaffFacilityQuestionPromptJa,
} from "../lib/staff-facility-theme-groups";
import { useSurveyIndicatorThresholdsStore } from "../stores/survey-indicator-thresholds-store";

import styles from "./survey-indicator-threshold-settings-view.module.scss";

type ThresholdProseListItem = {
  key: string;
  lead: string;
  body: string;
};

type ThresholdProseCell = {
  body: string;
  formula?: string;
  listTitle?: string;
  listItems?: readonly ThresholdProseListItem[];
  footnote?: string;
};

type HlTableRow = {
  key: string;
  indicatorJa: string;
  meaning: ThresholdProseCell;
  howToCalc: ThresholdProseCell;
  control: "hl-likert" | "hl-likert-shared" | "hl-gap" | "hl-warn";
  bestPracticeDivisionJa: string;
  bestPracticeAreaJa: string;
  bestPracticeHomuchoJa: string;
};

type StaffTableRow = {
  key: string;
  indicatorJa: string;
  meaning: ThresholdProseCell;
  howToCalc: ThresholdProseCell;
  staffSettingRole: "staff-likert" | "staff-likert-shared";
  bestPracticeDivisionJa: string;
  bestPracticeAreaJa: string;
  bestPracticeHomuchoJa: string;
};

function formatStaffThemeAverageIntroJa(questionIds: readonly number[]): string {
  const list = questionIds.join("、");
  if (questionIds.length === 1) {
    return `設問${list}の平均点`;
  }
  return `設問${list}の平均点`;
}

function staffHowToCalcCellForTheme(def: (typeof STAFF_FACILITY_THEME_DEFS)[number]): ThresholdProseCell {
  return {
    body: formatStaffThemeAverageIntroJa(def.questionIds),
    listTitle: "設問の内容",
    listItems: def.questionIds.map((q) => {
      const ja = getStaffFacilityQuestionPromptJa(q) ?? "";
      return {
        key: `staff-q-${String(q)}`,
        lead: `設問${String(q)}`,
        body: ja,
      };
    }),
  };
}

function ThresholdProseCellView({ content }: { content: ThresholdProseCell }) {
  const hasList = content.listItems !== undefined && content.listItems.length > 0;
  const hasBody = content.body.trim().length > 0;
  const hasFormula = content.formula !== undefined && content.formula.trim().length > 0;
  return (
    <div className={styles.cellProse}>
      {hasBody ? <p className={styles.cellProseBody}>{content.body}</p> : null}
      {hasFormula ? <div className={styles.formulaBlock}>{content.formula}</div> : null}
      {hasList ? (
        <>
          {content.listTitle !== undefined && content.listTitle !== "" ? (
            <div className={styles.cellProseListTitle}>{content.listTitle}</div>
          ) : null}
          <ul className={styles.cellProseList}>
            {content.listItems?.map((item) => (
              <li key={item.key} className={styles.cellProseListItem}>
                <Typography.Text strong className={styles.cellProseListLead}>
                  {item.lead}
                </Typography.Text>
                <span className={styles.cellProseListSep}>：</span>
                <span className={styles.cellProseListBody}>{item.body}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {content.footnote !== undefined && content.footnote !== "" ? (
        <p className={styles.cellProseFoot}>{content.footnote}</p>
      ) : null}
    </div>
  );
}

const BEST_PRACTICE_PERSONA_LABEL: Record<"division" | "area" | "homucho", string> = {
  division: "全社",
  area: "エリア",
  homucho: "施設",
};

function splitBestPracticeToBadges(text: string): readonly string[] {
  const parts = text
    .split(/(?<=[。；;])\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length > 0) {
    return parts;
  }
  const trimmed = text.trim();
  return trimmed !== "" ? [trimmed] : [];
}

function BestPracticeColumnTitle() {
  return (
    <div className={styles.bestPracticeColumnHead}>
      <Tag bordered={false} className={styles.bestPracticeHeadBadge}>
        ベストプラクティス
      </Tag>
      <Tag bordered={false} className={styles.bestPracticeHeadBadgeAlt}>
        推奨アクション
      </Tag>
    </div>
  );
}

function BestPracticeResponseCell({
  divisionJa,
  areaJa,
  homuchoJa,
  viewerPersona,
}: {
  divisionJa: string;
  areaJa: string;
  homuchoJa: string;
  viewerPersona: "division" | "area" | "homucho";
}) {
  const body =
    viewerPersona === "division" ? divisionJa : viewerPersona === "area" ? areaJa : homuchoJa;
  const badges = useMemo(() => splitBestPracticeToBadges(body), [body]);

  return (
    <div className={styles.bestPracticeCell}>
      <Tag bordered={false} className={styles.bestPracticePersonaBadge}>
        {BEST_PRACTICE_PERSONA_LABEL[viewerPersona]}
      </Tag>
      <div className={styles.bestPracticeBadges}>
        {badges.map((label, index) => (
          <Tag
            key={`${viewerPersona}-${String(index)}`}
            bordered={false}
            className={styles.bestPracticeBadge}
          >
            {label}
          </Tag>
        ))}
      </div>
    </div>
  );
}

function BookmarkGlyph({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M19 21l-7-4-7 4V5a2 2 0 012-2h10a2 2 0 012 2v16z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type SurveyQuestionListItem = {
  key: string;
  lead: string;
  body: string;
};

type SurveyQuestionGroupJa = {
  key: string;
  titleJa: string;
  purposeJa: string;
  items: SurveyQuestionListItem[];
};

function formatThresholdNumber(value: number): string {
  return new Intl.NumberFormat("ja-JP", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function SurveyQuestionGroupsCollapse({ groups }: { groups: readonly SurveyQuestionGroupJa[] }) {
  const nonEmpty = groups.filter((g) => g.items.length > 0);
  if (nonEmpty.length === 0) {
    return (
      <Typography.Text type="secondary" className={styles.questionListEmpty}>
        設問リストがありません。
      </Typography.Text>
    );
  }

  const collapseItems: CollapseProps["items"] = nonEmpty.map((g) => ({
    key: g.key,
    label: (
      <div className={styles.questionCollapseLabel}>
        <Typography.Text strong className={styles.questionCollapseTitle}>
          {g.titleJa}
        </Typography.Text>
        <Typography.Text type="secondary" className={styles.questionCollapsePurpose}>
          {g.purposeJa}
        </Typography.Text>
      </div>
    ),
    children: (
      <ul className={styles.questionList}>
        {g.items.map((item) => (
          <li key={item.key} className={styles.questionListItem}>
            <Typography.Text strong className={styles.questionListLead}>
              {item.lead}
            </Typography.Text>
            <span className={styles.questionListSep}>：</span>
            <span className={styles.questionListBody}>{item.body}</span>
          </li>
        ))}
      </ul>
    ),
  }));

  return (
    <Collapse
      className={styles.questionCollapse}
      bordered={false}
      defaultActiveKey={[]}
      items={collapseItems}
    />
  );
}

export type SurveyIndicatorThresholdSettingsViewProps = {
  readOnly?: boolean;
  viewerPersona?: "division" | "area" | "homucho";
};

export function SurveyIndicatorThresholdSettingsView({
  readOnly = false,
  viewerPersona: viewerPersonaProp,
}: SurveyIndicatorThresholdSettingsViewProps) {
  const thresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);
  const setThresholds = useSurveyIndicatorThresholdsStore((s) => s.setThresholds);

  const viewerPersona: "division" | "area" | "homucho" =
    viewerPersonaProp ?? (readOnly ? "area" : "division");

  const apply = useCallback(
    (next: SurveyIndicatorThresholdsV1) => {
      if (readOnly) return;
      setThresholds(normalizeSurveyIndicatorThresholdsV1(next));
    },
    [readOnly, setThresholds],
  );

  const lik = thresholds.hlManagerLikert;
  const gap = thresholds.hlIdealRealityGap;
  const staff = thresholds.staffThemeLikert;
  const warn = thresholds.hlLowMotivationWarning;

  const hlRows: HlTableRow[] = useMemo(
    () =>
      HL_SETTINGS_ROWS_JA.map((row) => ({
        key: row.key,
        indicatorJa: row.indicatorJa,
        meaning: { body: row.meaningBody },
        howToCalc: { body: "", formula: row.formula },
        control: row.control,
        bestPracticeDivisionJa: row.bestPracticeDivisionJa,
        bestPracticeAreaJa: row.bestPracticeAreaJa,
        bestPracticeHomuchoJa: row.bestPracticeHomuchoJa,
      })),
    [],
  );

  const staffQuestionGroups: SurveyQuestionGroupJa[] = useMemo(() => {
    return STAFF_FACILITY_THEME_DEFS.map((def, index) => {
      const meta = STAFF_SURVEY_SETTINGS_THEME_ROWS[index];
      if (meta === undefined) {
        throw new Error("Staff survey settings: theme copy length must match STAFF_FACILITY_THEME_DEFS.");
      }
      const items: SurveyQuestionListItem[] = def.questionIds.map((q) => ({
        key: `staff-q-${String(q)}`,
        lead: `設問${String(q)}`,
        body: getStaffFacilityQuestionPromptJa(q) ?? "",
      }));
      return {
        key: def.key,
        titleJa: def.labelJa,
        purposeJa: meta.meaningBody,
        items,
      };
    });
  }, []);

  const hlQuestionGroups: SurveyQuestionGroupJa[] = useMemo(() => {
    return HL_SURVEY_QUESTION_GROUP_DEFS.map((def) => {
      const items: SurveyQuestionListItem[] = [];
      for (const n of def.questionNumbers) {
        const body = getHlSurveyQuestionTooltipJa(n);
        if (body === undefined || body.trim() === "") {
          continue;
        }
        items.push({ key: `hl-q-${String(n)}`, lead: `設問${String(n)}`, body });
      }
      return {
        key: def.key,
        titleJa: def.titleJa,
        purposeJa: def.purposeJa,
        items,
      };
    });
  }, []);

  const staffRows: StaffTableRow[] = useMemo(() => {
    return STAFF_FACILITY_THEME_DEFS.map((def, index) => {
      const meta = STAFF_SURVEY_SETTINGS_THEME_ROWS[index];
      if (meta === undefined) {
        throw new Error("Staff survey settings: row copy length must match STAFF_FACILITY_THEME_DEFS.");
      }
      const bp = STAFF_SURVEY_BEST_PRACTICE_JA[def.key];
      return {
        key: def.key,
        indicatorJa: def.labelJa,
        meaning: { body: meta.meaningBody },
        howToCalc: staffHowToCalcCellForTheme(def),
        staffSettingRole: index === 0 ? "staff-likert" : "staff-likert-shared",
        bestPracticeDivisionJa: bp.divisionJa,
        bestPracticeAreaJa: bp.areaJa,
        bestPracticeHomuchoJa: bp.homuchoJa,
      };
    });
  }, []);

  const scoreColumnTitle = readOnly ? "評価閾値" : "スコア設定";

  const hlColumns: ColumnsType<HlTableRow> = useMemo(
    () => [
      {
        title: "指標",
        key: "indicator",
        width: 240,
        fixed: "left",
        render: (_, row) => (
          <Typography.Text strong style={{ display: "block" }}>
            {row.indicatorJa}
          </Typography.Text>
        ),
      },
      {
        title: "管理上の意味",
        key: "meaning",
        width: 300,
        render: (_, row) => <ThresholdProseCellView content={row.meaning} />,
      },
      {
        title: "算出方法",
        key: "howToCalc",
        width: 300,
        render: (_, row) => <ThresholdProseCellView content={row.howToCalc} />,
      },
      {
        title: <BestPracticeColumnTitle />,
        key: "bestPractice",
        width: 380,
        onCell: () => ({ className: styles.bestPracticeTableCell }),
        render: (_, row) => (
          <BestPracticeResponseCell
            divisionJa={row.bestPracticeDivisionJa}
            areaJa={row.bestPracticeAreaJa}
            homuchoJa={row.bestPracticeHomuchoJa}
            viewerPersona={viewerPersona}
          />
        ),
      },
      {
        title: scoreColumnTitle,
        key: "controls",
        width: 300,
        render: (_, row) => {
          if (row.control === "hl-likert") {
            return (
              <div className={styles.settingCell}>
                <div className={styles.settingStack}>
                  <div className={styles.settingRow}>
                    <span className={styles.settingLabel}>不良：平均 &lt;</span>
                    {readOnly ? (
                      <Typography.Text className={styles.settingReadOnlyValue}>
                        {formatThresholdNumber(lik.badBelow)}
                      </Typography.Text>
                    ) : (
                      <InputNumber
                        size="small"
                        className={styles.settingInputNumber}
                        min={1}
                        max={4.99}
                        step={0.01}
                        value={lik.badBelow}
                        onChange={(v) => {
                          if (v === null) return;
                          apply({ ...thresholds, hlManagerLikert: { ...lik, badBelow: v }, version: 1 });
                        }}
                      />
                    )}
                  </div>
                  <div className={styles.settingRow}>
                    <span className={styles.settingLabel}>良好：平均 ≥</span>
                    {readOnly ? (
                      <Typography.Text className={styles.settingReadOnlyValue}>
                        {formatThresholdNumber(lik.goodFrom)}
                      </Typography.Text>
                    ) : (
                      <InputNumber
                        size="small"
                        className={styles.settingInputNumber}
                        min={1.01}
                        max={5}
                        step={0.01}
                        value={lik.goodFrom}
                        onChange={(v) => {
                          if (v === null) return;
                          apply({ ...thresholds, hlManagerLikert: { ...lik, goodFrom: v }, version: 1 });
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          }
          if (row.control === "hl-likert-shared") {
            return (
              <div className={styles.settingCell}>
                <span className={styles.settingHint}>
                  {readOnly
                    ? "「全社意欲平均」の2つの閾値を使用します。"
                    : "「全社意欲平均」行のスコア設定を使用します。"}
                </span>
              </div>
            );
          }
          if (row.control === "hl-gap") {
            return (
              <div className={styles.settingCell}>
                <div className={styles.settingStack}>
                  <div className={styles.settingRow}>
                    <span className={styles.settingLabel}>良好：差 ≤</span>
                    {readOnly ? (
                      <Typography.Text className={styles.settingReadOnlyValue}>
                        {formatThresholdNumber(gap.goodAtMost)}
                      </Typography.Text>
                    ) : (
                      <InputNumber
                        size="small"
                        className={styles.settingInputNumber}
                        min={0}
                        max={5}
                        step={0.01}
                        value={gap.goodAtMost}
                        onChange={(v) => {
                          if (v === null) return;
                          apply({ ...thresholds, hlIdealRealityGap: { ...gap, goodAtMost: v }, version: 1 });
                        }}
                      />
                    )}
                  </div>
                  <div className={styles.settingRow}>
                    <span className={styles.settingLabel}>普通：差 ≤</span>
                    {readOnly ? (
                      <Typography.Text className={styles.settingReadOnlyValue}>
                        {formatThresholdNumber(gap.normalAtMost)}
                      </Typography.Text>
                    ) : (
                      <InputNumber
                        size="small"
                        className={styles.settingInputNumber}
                        min={0}
                        max={5}
                        step={0.01}
                        value={gap.normalAtMost}
                        onChange={(v) => {
                          if (v === null) return;
                          apply({ ...thresholds, hlIdealRealityGap: { ...gap, normalAtMost: v }, version: 1 });
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          }
          if (row.control === "hl-warn") {
            return (
              <div className={styles.settingCell}>
                <div className={styles.settingRow}>
                  <span className={styles.settingLabel}>不良：比率 ≥</span>
                  {readOnly ? (
                    <Typography.Text className={styles.settingReadOnlyValue}>
                      {formatThresholdNumber(warn.badShareFrom)}
                    </Typography.Text>
                  ) : (
                    <InputNumber
                      size="small"
                      className={styles.settingInputNumber}
                      min={0.01}
                      max={0.99}
                      step={0.01}
                      value={warn.badShareFrom}
                      onChange={(v) => {
                        if (v === null) return;
                        apply({ ...thresholds, hlLowMotivationWarning: { badShareFrom: v }, version: 1 });
                      }}
                    />
                  )}
                </div>
              </div>
            );
          }
          return null;
        },
      },
    ],
    [readOnly, viewerPersona, scoreColumnTitle, thresholds, apply, lik, gap, warn],
  );

  const staffColumns: ColumnsType<StaffTableRow> = useMemo(() => {
    const leadStaffThemeLabelJa = STAFF_FACILITY_THEME_DEFS[0]?.labelJa ?? "—";
    return [
      {
        title: "指標",
        key: "indicator",
        width: 240,
        fixed: "left",
        render: (_, row) => (
          <Typography.Text strong style={{ display: "block" }}>
            {row.indicatorJa}
          </Typography.Text>
        ),
      },
      {
        title: "管理上の意味",
        key: "meaning",
        width: 300,
        render: (_, row) => <ThresholdProseCellView content={row.meaning} />,
      },
      {
        title: "算出方法",
        key: "howToCalc",
        width: 300,
        render: (_, row) => <ThresholdProseCellView content={row.howToCalc} />,
      },
      {
        title: <BestPracticeColumnTitle />,
        key: "bestPractice",
        width: 380,
        onCell: () => ({ className: styles.bestPracticeTableCell }),
        render: (_, row) => (
          <BestPracticeResponseCell
            divisionJa={row.bestPracticeDivisionJa}
            areaJa={row.bestPracticeAreaJa}
            homuchoJa={row.bestPracticeHomuchoJa}
            viewerPersona={viewerPersona}
          />
        ),
      },
      {
        title: scoreColumnTitle,
        key: "controls",
        width: 300,
        render: (_, row) => {
          if (row.staffSettingRole === "staff-likert") {
            return (
              <div className={styles.settingCell}>
                <div className={styles.settingStack}>
                  <div className={styles.settingRow}>
                    <span className={styles.settingLabel}>不良：平均 &lt;</span>
                    {readOnly ? (
                      <Typography.Text className={styles.settingReadOnlyValue}>
                        {formatThresholdNumber(staff.badBelow)}
                      </Typography.Text>
                    ) : (
                      <InputNumber
                        size="small"
                        className={styles.settingInputNumber}
                        min={1}
                        max={4.99}
                        step={0.01}
                        value={staff.badBelow}
                        onChange={(v) => {
                          if (v === null) return;
                          apply({ ...thresholds, staffThemeLikert: { ...staff, badBelow: v }, version: 1 });
                        }}
                      />
                    )}
                  </div>
                  <div className={styles.settingRow}>
                    <span className={styles.settingLabel}>良好：平均 ≥</span>
                    {readOnly ? (
                      <Typography.Text className={styles.settingReadOnlyValue}>
                        {formatThresholdNumber(staff.goodFrom)}
                      </Typography.Text>
                    ) : (
                      <InputNumber
                        size="small"
                        className={styles.settingInputNumber}
                        min={1.01}
                        max={5}
                        step={0.01}
                        value={staff.goodFrom}
                        onChange={(v) => {
                          if (v === null) return;
                          apply({ ...thresholds, staffThemeLikert: { ...staff, goodFrom: v }, version: 1 });
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className={styles.settingCell}>
              <span className={styles.settingHint}>
                {readOnly
                  ? `「${leadStaffThemeLabelJa}」行の2つの閾値を全テーマで共用します。`
                  : `「${leadStaffThemeLabelJa}」行のスコア設定を全テーマで共用します。`}
              </span>
            </div>
          );
        },
      },
    ];
  }, [readOnly, viewerPersona, scoreColumnTitle, thresholds, apply, staff]);

  return (
    <div className="SurveyIndicatorThresholdSettingsView">
      <Card>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          {readOnly ? "評価指標の閾値（閲覧）" : "評価指標の設定"}
        </Typography.Title>

        <Tabs
          className={styles.surveyTabs}
          defaultActiveKey="staff"
          items={[
            {
              key: "staff",
              label: "施設スタッフ",
              children: (
                <>
                  <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                      <BookmarkGlyph className={styles.sectionTitleIcon} />
                      施設スタッフアンケート
                    </h2>
                    <h3 className={styles.subsectionTitle}>設問一覧</h3>
                    <SurveyQuestionGroupsCollapse groups={staffQuestionGroups} />
                  </section>
                  <section className={styles.section}>
                    <h3 className={styles.subsectionTitle}>指標設定テーブル</h3>
                    <Table<StaffTableRow>
                      bordered
                      className={`SurveyIndicatorThresholdSettingsView__tableStaff ${styles.thresholdTable}`}
                      rowKey="key"
                      columns={staffColumns}
                      dataSource={staffRows}
                      pagination={false}
                      scroll={{ x: 1740 }}
                      tableLayout="fixed"
                    />
                  </section>
                </>
              ),
            },
            {
              key: "homelead",
              label: "ホーム長",
              children: (
                <>
                  <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>
                      <BookmarkGlyph className={styles.sectionTitleIcon} />
                      ホーム長アンケート
                    </h2>
                    <h3 className={styles.subsectionTitle}>設問一覧</h3>
                    <SurveyQuestionGroupsCollapse groups={hlQuestionGroups} />
                  </section>
                  <section className={styles.section}>
                    <h3 className={styles.subsectionTitle}>指標設定テーブル</h3>
                    <Table<HlTableRow>
                      bordered
                      className={`SurveyIndicatorThresholdSettingsView__tableHl ${styles.thresholdTable}`}
                      rowKey="key"
                      columns={hlColumns}
                      dataSource={hlRows}
                      pagination={false}
                      scroll={{ x: 1740 }}
                      tableLayout="fixed"
                    />
                  </section>
                </>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}

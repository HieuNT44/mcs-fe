"use client";

import { ArrowLeftOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  ConfigProvider,
  DatePicker,
  Select,
  Space,
  Table,
  Tooltip,
  Typography,
} from "antd";
import jaJP from "antd/locale/ja_JP";
import type { ColumnsType } from "antd/es/table";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { computeHlSurveyQuestionAverages, formatHlSurveyAverageCell } from "../lib/hl-survey-column-averages";
import { computeHlManagerOverviewMetrics } from "../lib/hl-manager-overview-metrics";
import { computeStaffFacilityThemeSummaries } from "../lib/staff-facility-theme-groups";
import { useSurveyIndicatorThresholdsStore } from "../stores/survey-indicator-thresholds-store";
import { getHlSurveyQuestionTooltipJa } from "../lib/hl-survey-detail-question-tooltips-ja";
import { formatHlSurveyQ10Cell } from "../lib/hl-survey-q10-display-ja";
import { surveyDetailTableColumnTitleJa } from "../lib/survey-detail-table-column-title";
import type { HlSurveyDocumentTableRow, SurveyDocumentStream } from "../types";

import { HlManagerOverviewCards } from "./hl-manager-overview-cards";
import { StaffFacilityThemeSummaryCards } from "./staff-facility-theme-summary-cards";

import styles from "./hl-survey-document-detail-view.module.scss";

dayjs.extend(customParseFormat);

const toolbarBlockClass =
  "HlSurveyDocumentDetailView__toolbar mb-4 rounded-lg border border-solid border-[var(--color-border-default)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-level-1)]";

const TIME_PARSE_FORMATS = [
  "M/D/YYYY H:mm:ss",
  "M/D/YYYY H:m:s",
  "M/D/YYYY H:mm",
  "M/D/YYYY",
  "YYYY-MM-DD HH:mm:ss",
  "YYYY-MM-DD",
] as const;

function parseSurveyRowTime(value: string): dayjs.Dayjs | null {
  const v = value.trim();
  if (v === "") {
    return null;
  }
  for (const f of TIME_PARSE_FORMATS) {
    const d = dayjs(v, f, true);
    if (d.isValid()) {
      return d;
    }
  }
  const loose = dayjs(v);
  return loose.isValid() ? loose : null;
}

function isQ10Column(csvTitle: string, jaTitle: string): boolean {
  const c = csvTitle.trim().toLowerCase();
  return c === "q10" || jaTitle.trim() === "設問10";
}

function parseQuestionNumber(csvTitle: string, jaTitle: string): number | null {
  const c = csvTitle.trim();
  const m = /^q(\d{1,2})$/i.exec(c);
  if (m?.[1] !== undefined) {
    const n = Number.parseInt(m[1], 10);
    if (n >= 1 && n <= 12) {
      return n;
    }
  }
  const mj = /^設問(\d{1,2})$/.exec(jaTitle.trim());
  if (mj?.[1] !== undefined) {
    const n = Number.parseInt(mj[1], 10);
    if (n >= 1 && n <= 12) {
      return n;
    }
  }
  return null;
}

function isClampedMultilineColumn(csvTitle: string, jaTitle: string): boolean {
  const c = csvTitle.trim().toLowerCase();
  const j = jaTitle.trim();
  return c === "q10" || c === "q12" || j === "設問10" || j === "設問12";
}

function columnWidthPx(
  idx: number,
  csvTitle: string,
  jaTitle: string,
  columnCount: number,
): number {
  if (idx < 4) {
    const fixedW = [156, 110, 190, 110][idx];
    return fixedW ?? 140;
  }
  if (isClampedMultilineColumn(csvTitle, jaTitle)) {
    return csvTitle.trim().toLowerCase() === "q12" || jaTitle === "設問12" ? 336 : 312;
  }
  if (columnCount <= 12) {
    return 120;
  }
  const cLower = csvTitle.trim().toLowerCase();
  const jTrim = jaTitle.trim();
  if (cLower === "q11" || jTrim === "設問11") {
    return 126;
  }
  return 90;
}

function columnWidthFacilityStaff(idx: number, columnCount: number): number {
  if (idx === 0) {
    return 156;
  }
  if (idx === 1) {
    return 200;
  }
  if (idx === 2) {
    return 148;
  }
  if (idx === columnCount - 1) {
    return 336;
  }
  return 96;
}

function resolveDetailColumnWidth(
  stream: SurveyDocumentStream,
  idx: number,
  csvTitle: string,
  jaTitle: string,
  columnCount: number,
): number {
  if (stream === "facility_staff") {
    return columnWidthFacilityStaff(idx, columnCount);
  }
  return columnWidthPx(idx, csvTitle, jaTitle, columnCount);
}

function resolveDetailClampedMultiline(
  stream: SurveyDocumentStream,
  idx: number,
  columnCount: number,
  csvTitle: string,
  jaTitle: string,
): boolean {
  if (stream === "facility_staff") {
    return idx === columnCount - 1;
  }
  return isClampedMultilineColumn(csvTitle, jaTitle);
}

function resolveDetailFixedLeft(stream: SurveyDocumentStream, idx: number): "left" | undefined {
  if (stream === "facility_staff") {
    return idx < 3 ? "left" : undefined;
  }
  return idx < 4 ? "left" : undefined;
}

export type HlSurveyDocumentDetailViewProps = {
  initial: {
    displayName: string;
    surveyStream: SurveyDocumentStream;
    columnKeys: string[];
    columnTitles: string[];
    rows: HlSurveyDocumentTableRow[];
    truncated: boolean;
    totalDataRows: number;
    returnedRowCount: number;
  };
};

export function HlSurveyDocumentDetailView({ initial }: HlSurveyDocumentDetailViewProps) {
  const router = useRouter();
  const {
    displayName,
    surveyStream,
    columnKeys,
    columnTitles,
    rows,
    truncated,
    totalDataRows,
    returnedRowCount,
  } = initial;

  const surveyIndicatorThresholds = useSurveyIndicatorThresholdsStore((s) => s.thresholds);

  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [areaFilters, setAreaFilters] = useState<string[]>([]);
  const [facilityFilters, setFacilityFilters] = useState<string[]>([]);

  const timeKey = columnKeys[0] ?? "c0";
  const areaKey = columnKeys[1] ?? "c1";
  const facilityKey = columnKeys[2] ?? "c2";

  const areaOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of rows) {
      const v = (row[areaKey] ?? "").trim();
      if (v !== "") {
        set.add(v);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b, "ja"));
  }, [rows, areaKey]);

  const facilityOptions = useMemo(() => {
    if (areaFilters.length === 0) {
      return [];
    }
    const areaSet = new Set(areaFilters);
    const set = new Set<string>();
    for (const row of rows) {
      const a = (row[areaKey] ?? "").trim();
      if (!areaSet.has(a)) {
        continue;
      }
      const v = (row[facilityKey] ?? "").trim();
      if (v !== "") {
        set.add(v);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b, "ja"));
  }, [rows, areaKey, facilityKey, areaFilters]);

  const handleAreaFiltersChange = useCallback(
    (next: string[]) => {
      setAreaFilters(next);
      if (next.length === 0) {
        setFacilityFilters([]);
        return;
      }
      const nextSet = new Set(next);
      const allowed = new Set<string>();
      for (const row of rows) {
        const a = (row[areaKey] ?? "").trim();
        if (!nextSet.has(a)) {
          continue;
        }
        const f = (row[facilityKey] ?? "").trim();
        if (f !== "") {
          allowed.add(f);
        }
      }
      setFacilityFilters((prev) => prev.filter((f) => allowed.has(f)));
    },
    [rows, areaKey, facilityKey],
  );

  const filteredRows = useMemo(() => {
    const [start, end] = dateRange ?? [null, null];
    const hasDate =
      start !== null &&
      end !== null &&
      start.isValid() &&
      end.isValid();

    const areaSet = new Set(areaFilters);
    const facilitySet = new Set(facilityFilters);

    return rows.filter((row) => {
      const areaVal = (row[areaKey] ?? "").trim();
      const facilityVal = (row[facilityKey] ?? "").trim();
      if (areaFilters.length > 0 && !areaSet.has(areaVal)) {
        return false;
      }
      if (facilityFilters.length > 0 && !facilitySet.has(facilityVal)) {
        return false;
      }
      if (hasDate && start !== null && end !== null) {
        const t = (row[timeKey] ?? "").trim();
        const parsed = parseSurveyRowTime(t);
        if (parsed === null) {
          return false;
        }
        if (parsed.isBefore(start.startOf("day")) || parsed.isAfter(end.endOf("day"))) {
          return false;
        }
      }
      return true;
    });
  }, [rows, timeKey, areaKey, facilityKey, areaFilters, facilityFilters, dateRange]);

  const filterActive =
    (dateRange?.[0] !== null &&
      dateRange?.[1] !== null &&
      dateRange?.[0]?.isValid() === true &&
      dateRange?.[1]?.isValid() === true) ||
    areaFilters.length > 0 ||
    facilityFilters.length > 0;

  const showQuestionAverageHeader = useMemo(() => {
    if (surveyStream === "hl_manager") {
      return columnKeys.length > 4;
    }
    return surveyStream === "facility_staff" && columnKeys.length > 5;
  }, [surveyStream, columnKeys.length]);

  const averagesAllRows = useMemo(
    () => computeHlSurveyQuestionAverages(rows, columnKeys, columnTitles, surveyStream),
    [rows, columnKeys, columnTitles, surveyStream],
  );

  const averagesFilteredRows = useMemo(
    () => computeHlSurveyQuestionAverages(filteredRows, columnKeys, columnTitles, surveyStream),
    [filteredRows, columnKeys, columnTitles, surveyStream],
  );

  const staffFacilityThemeSummaries = useMemo(() => {
    if (surveyStream !== "facility_staff" || columnKeys.length <= 5) {
      return null;
    }
    return computeStaffFacilityThemeSummaries(
      averagesFilteredRows,
      columnKeys.length,
      surveyIndicatorThresholds.staffThemeLikert,
    );
  }, [surveyStream, columnKeys.length, averagesFilteredRows, surveyIndicatorThresholds.staffThemeLikert]);

  const hlManagerOverviewMetrics = useMemo(() => {
    if (surveyStream !== "hl_manager") {
      return null;
    }
    return computeHlManagerOverviewMetrics(filteredRows, columnKeys, columnTitles);
  }, [surveyStream, filteredRows, columnKeys, columnTitles]);

  const tableMetrics = useMemo(() => {
    const n = columnKeys.length;
    const widths = columnKeys.map((_, idx) => {
      const csvTitle = columnTitles[idx] ?? "";
      const jaTitle = surveyDetailTableColumnTitleJa(surveyStream, idx, n, csvTitle);
      return resolveDetailColumnWidth(surveyStream, idx, csvTitle, jaTitle, n);
    });
    const scrollX = widths.reduce((acc, w) => acc + w, 0);
    const leadColSpan = surveyStream === "hl_manager" ? 4 : 3;
    const questionSliceEnd = surveyStream === "facility_staff" ? n - 1 : n;
    const leadWidthPx = widths.slice(0, leadColSpan).reduce((a, b) => a + b, 0);
    return { scrollX, widths, leadColSpan, questionSliceEnd, leadWidthPx, n };
  }, [columnKeys, columnTitles, surveyStream]);

  const columns: ColumnsType<HlSurveyDocumentTableRow & { key: string }> = useMemo(() => {
    const n = columnKeys.length;
    const leadColSpan = surveyStream === "hl_manager" ? 4 : 3;
    return columnKeys.map((key, idx) => {
      const csvTitle = columnTitles[idx] ?? key;
      const jaTitle = surveyDetailTableColumnTitleJa(surveyStream, idx, n, csvTitle);
      const w = resolveDetailColumnWidth(surveyStream, idx, csvTitle, jaTitle, n);
      const clamped = resolveDetailClampedMultiline(surveyStream, idx, n, csvTitle, jaTitle);
      const fixedLeft = resolveDetailFixedLeft(surveyStream, idx);
      const qNum =
        surveyStream === "hl_manager" ? parseQuestionNumber(csvTitle, jaTitle) : null;
      const qTip = qNum !== null ? getHlSurveyQuestionTooltipJa(qNum) : undefined;

      const isStaffQuestionCol = surveyStream === "facility_staff" && idx >= 3 && idx < n - 1;
      const isLastLeadColumn = idx === leadColSpan - 1;
      const isQuestionScoreCol =
        surveyStream === "facility_staff" ? isStaffQuestionCol : qNum !== null;

      const headerClassParts: string[] = [];
      if (isQuestionScoreCol) {
        headerClassParts.push(styles.thQuestion);
      }
      if (isLastLeadColumn) {
        headerClassParts.push(styles.thLeadEnd);
      }

      const bodyClassParts: string[] = [];
      if (isQuestionScoreCol) {
        bodyClassParts.push(styles.tdQuestion);
      }
      if (isLastLeadColumn) {
        bodyClassParts.push(styles.tdLeadEnd);
      }

      return {
        title:
          surveyStream === "facility_staff" ? (
            isStaffQuestionCol ? (
              <span className={styles.headerQuestion}>
                <span>{jaTitle}</span>
                <Tooltip title={csvTitle} placement="topLeft" styles={{ root: { maxWidth: 520 } }}>
                  <QuestionCircleOutlined
                    className={styles.headerQuestionIcon}
                    aria-label="設問の説明"
                  />
                </Tooltip>
              </span>
            ) : (
              <Tooltip title={csvTitle} placement="topLeft" styles={{ root: { maxWidth: 520 } }}>
                <span>{jaTitle}</span>
              </Tooltip>
            )
          ) : qTip !== undefined ? (
            <span className={styles.headerQuestion}>
              <span>{jaTitle}</span>
              <Tooltip title={qTip} placement="topLeft">
                <QuestionCircleOutlined className={styles.headerQuestionIcon} aria-label="設問の説明" />
              </Tooltip>
            </span>
          ) : (
            jaTitle
          ),
        dataIndex: key,
        key,
        width: w,
        fixed: fixedLeft,
        ellipsis: false,
        onHeaderCell:
          headerClassParts.length > 0
            ? () => ({
                className: headerClassParts.join(" "),
              })
            : undefined,
        onCell:
          bodyClassParts.length > 0
            ? () => ({
                className: bodyClassParts.join(" "),
              })
            : undefined,
        render: (value: unknown) => {
          const text = value === null || value === undefined ? "" : String(value);
          if (clamped) {
            if (text === "") {
              return <span className={styles.cellWrap}>—</span>;
            }
            const displayText =
              surveyStream === "hl_manager" && isQ10Column(csvTitle, jaTitle)
                ? formatHlSurveyQ10Cell(text)
                : text;
            return (
              <Tooltip title={displayText} placement="topLeft" styles={{ root: { maxWidth: 560 } }}>
                <span className={styles.clamped3}>{displayText}</span>
              </Tooltip>
            );
          }
          return <span className={styles.cellWrap}>{text === "" ? "—" : text}</span>;
        },
      };
    });
  }, [columnKeys, columnTitles, surveyStream]);

  const dataSource = useMemo(
    () =>
      filteredRows.map((row, rowIdx) => ({
        ...row,
        key: String(rowIdx),
      })),
    [filteredRows],
  );

  const { scrollX, widths: avgBarWidths, leadColSpan, questionSliceEnd, leadWidthPx, n: avgBarN } =
    tableMetrics;

  const tableRootRef = useRef<HTMLDivElement>(null);
  const avgBarScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showQuestionAverageHeader) {
      return;
    }
    const root = tableRootRef.current;
    const avgBar = avgBarScrollRef.current;
    if (root === null || avgBar === null) {
      return;
    }

    const collectScrollTargets = (): HTMLElement[] => {
      const out: HTMLElement[] = [];
      root.querySelectorAll(".ant-table-content, .ant-table-body").forEach((node) => {
        const el = node as HTMLElement;
        if (el.scrollWidth > el.clientWidth + 1) {
          out.push(el);
        }
      });
      return out;
    };

    let locked = false;
    const tableHandlers: Array<{ el: HTMLElement; fn: () => void }> = [];

    const bindTable = () => {
      tableHandlers.forEach(({ el, fn }) => {
        el.removeEventListener("scroll", fn);
      });
      tableHandlers.length = 0;
      collectScrollTargets().forEach((el) => {
        const fn = () => {
          if (locked) {
            return;
          }
          locked = true;
          const sl = el.scrollLeft;
          if (avgBar.scrollLeft !== sl) {
            avgBar.scrollLeft = sl;
          }
          collectScrollTargets().forEach((t) => {
            if (t !== el && t.scrollLeft !== sl) {
              t.scrollLeft = sl;
            }
          });
          locked = false;
        };
        el.addEventListener("scroll", fn, { passive: true });
        tableHandlers.push({ el, fn });
      });
    };

    const onAvgBarScroll = () => {
      if (locked) {
        return;
      }
      locked = true;
      const sl = avgBar.scrollLeft;
      collectScrollTargets().forEach((t) => {
        if (t.scrollLeft !== sl) {
          t.scrollLeft = sl;
        }
      });
      locked = false;
    };

    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        bindTable();
      });
    });
    avgBar.addEventListener("scroll", onAvgBarScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      avgBar.removeEventListener("scroll", onAvgBarScroll);
      tableHandlers.forEach(({ el, fn }) => {
        el.removeEventListener("scroll", fn);
      });
    };
  }, [showQuestionAverageHeader, scrollX, dataSource.length]);

  const responseTimeRangeJa = useMemo(() => {
    if (filteredRows.length === 0) {
      return null;
    }
    let min: dayjs.Dayjs | null = null;
    let max: dayjs.Dayjs | null = null;
    for (const row of filteredRows) {
      const parsed = parseSurveyRowTime(String(row[timeKey] ?? ""));
      if (parsed === null) {
        continue;
      }
      if (min === null || parsed.isBefore(min)) {
        min = parsed;
      }
      if (max === null || parsed.isAfter(max)) {
        max = parsed;
      }
    }
    if (min === null || max === null) {
      return null;
    }
    const fmt = (d: dayjs.Dayjs): string => d.format("YYYY年M月D日 HH:mm");
    return `${fmt(min)} ～ ${fmt(max)}`;
  }, [filteredRows, timeKey]);

  const summaryBlock =
    totalDataRows > 0 ? (
      <Typography.Text className={styles.toolbarSummaryText}>
        調査回答は <strong>{String(filteredRows.length)}</strong> 件です。
        {filterActive ? "（フィルター適用中）" : null}
      </Typography.Text>
    ) : (
      <Typography.Text className={styles.toolbarSummaryText}>
        データ行がありません（ヘッダーのみ、または空のファイルです）。
      </Typography.Text>
    );

  return (
    <ConfigProvider locale={jaJP}>
      <div className="HlSurveyDocumentDetailView">
        <div className={toolbarBlockClass}>
          <Space direction="vertical" size={16} className="w-full">
            <div>
              <Button
                type="link"
                icon={<ArrowLeftOutlined />}
                className="px-0"
                onClick={() => {
                  router.push("/hl-surveys");
                }}
              >
                調査データ一覧へ戻る
              </Button>
            </div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {displayName}
            </Typography.Title>
            <Space direction="vertical" size={4}>
              {summaryBlock}
              {responseTimeRangeJa !== null ? (
                <Typography.Text className={styles.toolbarSummaryText}>
                  回答期間：{responseTimeRangeJa}
                </Typography.Text>
              ) : null}
            </Space>
            <Space wrap size={[12, 12]} className={`w-full ${styles.toolbarFilters}`}>
              <DatePicker.RangePicker
                allowClear
                className="min-w-[240px] sm:min-w-[280px]"
                placeholder={["開始日", "終了日"]}
                value={dateRange}
                onChange={(dates) => {
                  setDateRange(dates);
                }}
              />
              <Select
                allowClear
                showSearch
                mode="multiple"
                maxTagCount="responsive"
                className="min-w-[200px] sm:min-w-[280px]"
                placeholder="エリアを選択（複数可）"
                value={areaFilters}
                onChange={(v) => {
                  handleAreaFiltersChange(v ?? []);
                }}
                options={areaOptions.map((a) => ({ label: a, value: a }))}
                optionFilterProp="label"
                filterOption={(input, option) =>
                  String(option?.label ?? "")
                    .toLowerCase()
                    .includes(input.toLowerCase())
                }
                listHeight={320}
              />
              <Select
                allowClear
                showSearch
                mode="multiple"
                maxTagCount="responsive"
                disabled={areaFilters.length === 0}
                className="min-w-[220px] sm:min-w-[280px]"
                placeholder={
                  areaFilters.length === 0 ? "先にエリアを選択してください" : "事業所を選択（複数可）"
                }
                value={facilityFilters}
                onChange={(v) => {
                  setFacilityFilters(v ?? []);
                }}
                options={facilityOptions.map((f) => ({ label: f, value: f }))}
                optionFilterProp="label"
                filterOption={(input, option) =>
                  String(option?.label ?? "")
                    .toLowerCase()
                    .includes(input.toLowerCase())
                }
                listHeight={320}
              />
            </Space>
            {truncated ? (
              <Alert
                type="warning"
                showIcon
                message={`先頭 ${String(returnedRowCount)} 件のみ表示しています。全件はCSVをダウンロードしてください。`}
              />
            ) : null}
          </Space>
        </div>
        {hlManagerOverviewMetrics !== null ? (
          <div className={toolbarBlockClass}>
            <HlManagerOverviewCards
              metrics={hlManagerOverviewMetrics}
              filterActive={filterActive}
              thresholds={surveyIndicatorThresholds}
            />
          </div>
        ) : null}
        {staffFacilityThemeSummaries !== null ? (
          <div className={toolbarBlockClass}>
            <StaffFacilityThemeSummaryCards
              items={staffFacilityThemeSummaries}
              filterActive={filterActive}
              likertThresholds={surveyIndicatorThresholds.staffThemeLikert}
            />
          </div>
        ) : null}
        <div className={showQuestionAverageHeader ? styles.tableWithAvg : undefined}>
          {showQuestionAverageHeader ? (
            <div className={styles.avgBarWrap}>
              <div
                className={styles.avgBarLead}
                style={{ width: leadWidthPx, minWidth: leadWidthPx }}
              >
                グループ全体の平均点数
              </div>
              <div ref={avgBarScrollRef} className={styles.avgBarScrollRegion}>
                <div className={styles.avgBarNums} style={{ minWidth: scrollX - leadWidthPx }}>
                  {columnKeys.slice(leadColSpan, questionSliceEnd).map((k, j) => {
                    const idx = leadColSpan + j;
                    return (
                      <div
                        key={`avg-bar-${k}`}
                        className={styles.avgBarCell}
                        style={{ width: avgBarWidths[idx], minWidth: avgBarWidths[idx] }}
                      >
                        {formatHlSurveyAverageCell(averagesAllRows[idx] ?? null)}
                      </div>
                    );
                  })}
                  {surveyStream === "facility_staff" ? (
                    <div
                      key="avg-bar-last"
                      className={styles.avgBarCell}
                      style={{
                        width: avgBarWidths[avgBarN - 1],
                        minWidth: avgBarWidths[avgBarN - 1],
                      }}
                    >
                      —
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
          <div ref={tableRootRef}>
            <Table<HlSurveyDocumentTableRow & { key: string }>
              className={`HlSurveyDocumentDetailView__table ${styles.tableShell}`}
              rowKey="key"
              columns={columns}
              dataSource={dataSource}
              tableLayout="fixed"
              scroll={{ x: scrollX }}
              pagination={{
                pageSize: 20,
                showSizeChanger: true,
                pageSizeOptions: [10, 20, 50, 100],
                showTotal: (t, range) =>
                  `${String(range[0])}-${String(range[1])} / ${String(t)} 件`,
              }}
            />
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
}

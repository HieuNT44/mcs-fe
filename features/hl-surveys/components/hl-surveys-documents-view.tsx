"use client";

import {
  DeleteOutlined,
  DownloadOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  ConfigProvider,
  DatePicker,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Upload,
} from "antd";
import jaJP from "antd/locale/ja_JP";
import type { UploadProps } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { Dayjs } from "dayjs";
import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";

import type { HlSurveyUploadStatus, SurveyDocumentStream } from "../types";
import {
  abortHlSurveyChunkedUploadAction,
  deleteHlSurveyDocumentAction,
  finalizeHlSurveyChunkedUploadAction,
  initHlSurveyChunkedUploadAction,
  listHlSurveyDocumentsPageAction,
  type HlSurveyDocumentRow,
} from "../actions/document-actions";
import { HL_SURVEY_UPLOAD_CHUNK_BYTES } from "../hl-survey-upload-constants";

const { RangePicker } = DatePicker;

type UploadCustomRequestOption = Parameters<NonNullable<UploadProps["customRequest"]>>[0];

const toolbarBlockClass =
  "HlSurveysDocumentsView__toolbar mb-4 rounded-lg border border-solid border-[var(--color-border-default)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-level-1)]";

const surveyStreamRowAccentColor: Record<SurveyDocumentStream, string> = {
  hl_manager: "#1677FF",
  facility_staff: "#13C2C2",
};

function formatUploadedAtJa(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

function displayUploader(name: string): string {
  const t = name.trim();
  return t === "" ? "—" : t;
}

type SurveyListStreamFilter = "all" | SurveyDocumentStream;

function surveyStreamLabel(stream: SurveyDocumentStream): string {
  return stream === "hl_manager" ? "HL（施設長）" : "施設スタッフ";
}

function uploadStatusTag(
  status: HlSurveyUploadStatus,
  options: { progressPercent?: number; errorMessage?: string },
): ReactNode {
  if (status === "done") {
    return <Tag color="success">完了</Tag>;
  }
  if (status === "uploading") {
    const pct = options.progressPercent;
    return (
      <Space size={6} wrap>
        <Tag color="processing">アップロード中</Tag>
        {pct !== undefined ? <span className="text-[var(--color-text-secondary)]">{pct}%</span> : null}
      </Space>
    );
  }
  return (
    <Space size={6} wrap>
      <Tag color="error" title={options.errorMessage}>
        失敗
      </Tag>
    </Space>
  );
}

export type HlSurveysDocumentsViewProps = {
  initial: {
    items: HlSurveyDocumentRow[];
    total: number;
    page: number;
    pageSize: number;
  };
};

type ListFilters = {
  fileNameQuery: string;
  dateRange: [Dayjs, Dayjs] | null;
  surveyStream: SurveyListStreamFilter;
};

export function HlSurveysDocumentsView({ initial }: HlSurveysDocumentsViewProps) {
  const { message } = App.useApp();
  const [items, setItems] = useState<HlSurveyDocumentRow[]>(initial.items);
  const [total, setTotal] = useState(initial.total);
  const [page, setPage] = useState(initial.page);
  const [pageSize, setPageSize] = useState(initial.pageSize);
  const [loading, setLoading] = useState(false);
  const [uploadProgressById, setUploadProgressById] = useState<Record<string, number>>({});
  const [fileNameQuery, setFileNameQuery] = useState("");
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [surveyStreamFilter, setSurveyStreamFilter] = useState<SurveyListStreamFilter>("all");
  const [uploadSurveyStream, setUploadSurveyStream] = useState<SurveyDocumentStream>("hl_manager");

  const loadPage = useCallback(
    async (nextPage: number, nextPageSize: number, filters: ListFilters) => {
      setLoading(true);
      try {
        const res = await listHlSurveyDocumentsPageAction({
          page: nextPage,
          pageSize: nextPageSize,
          fileNameQuery: filters.fileNameQuery.trim() || undefined,
          uploadedFromIso: filters.dateRange?.[0]?.startOf("day").toISOString(),
          uploadedToIso: filters.dateRange?.[1]?.endOf("day").toISOString(),
          surveyStream: filters.surveyStream,
        });
        if (!res.ok) {
          message.error(res.message);
          return;
        }
        setItems(res.data.items);
        setTotal(res.data.total);
        setPage(res.data.page);
        setPageSize(res.data.pageSize);
      } finally {
        setLoading(false);
      }
    },
    [message],
  );

  const fetchCurrent = useCallback(
    (nextPage: number, nextPageSize: number) => {
      void loadPage(nextPage, nextPageSize, {
        fileNameQuery,
        dateRange,
        surveyStream: surveyStreamFilter,
      });
    },
    [loadPage, fileNameQuery, dateRange, surveyStreamFilter],
  );

  const handleUpload = useCallback(
    async (options: UploadCustomRequestOption) => {
      const { file, onError, onSuccess } = options;
      if (!(file instanceof File)) {
        onError?.(new Error("Invalid file"));
        return;
      }
      const totalChunks = Math.ceil(file.size / HL_SURVEY_UPLOAD_CHUNK_BYTES);
      let documentId: string | undefined;
      try {
        const initRes = await initHlSurveyChunkedUploadAction({
          displayName: file.name.trim(),
          totalBytes: file.size,
          totalChunks,
          surveyStream: uploadSurveyStream,
        });
        if (!initRes.ok) {
          message.error(initRes.message);
          onError?.(new Error(initRes.message));
          return;
        }
        documentId = initRes.data.documentId;
        const uploadId = documentId;
        setUploadProgressById((prev) => ({ ...prev, [uploadId]: 0 }));
        await loadPage(1, pageSize, {
          fileNameQuery,
          dateRange,
          surveyStream: surveyStreamFilter,
        });

        for (let i = 0; i < totalChunks; i += 1) {
          const start = i * HL_SURVEY_UPLOAD_CHUNK_BYTES;
          const end = Math.min(start + HL_SURVEY_UPLOAD_CHUNK_BYTES, file.size);
          const blob = file.slice(start, end);
          const fd = new FormData();
          fd.append("documentId", uploadId);
          fd.append("chunkIndex", String(i));
          fd.append("totalChunks", String(totalChunks));
          fd.append("chunk", blob, `part-${i}`);
          const res = await fetch("/api/hl-surveys/upload/chunk", { method: "POST", body: fd });
          const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
          if (!res.ok || body.ok !== true) {
            const msg =
              typeof body.message === "string"
                ? body.message
                : `チャンク ${String(i + 1)} の送信に失敗しました。`;
            await abortHlSurveyChunkedUploadAction({ documentId: uploadId, message: msg });
            message.error(msg);
            onError?.(new Error(msg));
            return;
          }
          setUploadProgressById((prev) => ({
            ...prev,
            [uploadId]: Math.round(((i + 1) / totalChunks) * 100),
          }));
        }

        const fin = await finalizeHlSurveyChunkedUploadAction({ documentId: uploadId });
        if (!fin.ok) {
          message.error(fin.message);
          onError?.(new Error(fin.message));
          return;
        }
        message.success("アップロードが完了しました。");
        onSuccess?.(fin.data);
      } catch {
        if (documentId !== undefined) {
          await abortHlSurveyChunkedUploadAction({
            documentId,
            message: "ネットワークエラーが発生しました。",
          });
        }
        message.error("アップロードに失敗しました。");
        onError?.(new Error("Network error"));
      } finally {
        if (documentId !== undefined) {
          const progressKey = documentId;
          setUploadProgressById((prev) => {
            const next = { ...prev };
            delete next[progressKey];
            return next;
          });
        }
        await loadPage(1, pageSize, {
          fileNameQuery,
          dateRange,
          surveyStream: surveyStreamFilter,
        });
      }
    },
    [dateRange, fileNameQuery, loadPage, message, pageSize, surveyStreamFilter, uploadSurveyStream],
  );

  const handleDelete = useCallback(
    async (documentId: string) => {
      const res = await deleteHlSurveyDocumentAction(documentId);
      if (!res.ok) {
        message.error(res.message);
        return;
      }
      message.success("削除しました。");
      const nextTotal = total - 1;
      const maxPage = Math.max(1, Math.ceil(nextTotal / pageSize));
      const nextPage = Math.min(page, maxPage);
      await loadPage(nextPage, pageSize, {
        fileNameQuery,
        dateRange,
        surveyStream: surveyStreamFilter,
      });
    },
    [dateRange, fileNameQuery, loadPage, message, page, pageSize, surveyStreamFilter, total],
  );

  const columns: ColumnsType<HlSurveyDocumentRow> = [
    {
      title: "ファイル名",
      dataIndex: "displayName",
      key: "displayName",
      fixed: "left",
      width: 200,
      ellipsis: true,
      onHeaderCell: () => ({
        style: {
          borderLeftWidth: 5,
          borderLeftStyle: "solid",
          borderLeftColor: "#F0F0F0",
        },
      }),
      onCell: (record) => ({
        style: {
          borderLeftWidth: 5,
          borderLeftStyle: "solid",
          borderLeftColor: surveyStreamRowAccentColor[record.surveyStream],
        },
      }),
      render: (value: string, record) =>
        record.uploadStatus === "done" ? (
          <Link
            href={`/hl-surveys/${encodeURIComponent(record.id)}`}
            className="max-w-full truncate text-[var(--ant-color-link)] hover:underline"
            title={value}
          >
            {value}
          </Link>
        ) : (
          value
        ),
    },
    {
      title: "調査種別",
      dataIndex: "surveyStream",
      key: "surveyStream",
      width: 138,
      render: (value: SurveyDocumentStream) => (
        <Tag color={value === "hl_manager" ? "blue" : "cyan"}>{surveyStreamLabel(value)}</Tag>
      ),
    },
    {
      title: "アップロード日時",
      dataIndex: "uploadedAt",
      key: "uploadedAt",
      width: 200,
      render: (value: string) => formatUploadedAtJa(value),
    },
    {
      title: "アップロード者",
      dataIndex: "uploadedByDisplayName",
      key: "uploadedByDisplayName",
      width: 180,
      ellipsis: true,
      render: (value: string) => displayUploader(value),
    },
    {
      title: "回答者数",
      dataIndex: "respondentCount",
      key: "respondentCount",
      width: 128,
      align: "left",
      onHeaderCell: () => ({
        style: { paddingRight: 16 },
      }),
      onCell: () => ({
        style: { paddingRight: 16 },
      }),
      render: (value: number, record) =>
        record.uploadStatus === "done" ? value : "—",
    },
    {
      title: "アップロード状態",
      key: "uploadStatus",
      width: 200,
      onHeaderCell: () => ({
        style: { paddingLeft: 12 },
      }),
      onCell: () => ({
        style: { paddingLeft: 12 },
      }),
      render: (_, record) =>
        uploadStatusTag(record.uploadStatus, {
          progressPercent: uploadProgressById[record.id],
          errorMessage: record.uploadStatusErrorMessage,
        }),
    },
    {
      title: "操作",
      key: "actions",
      width: 240,
      render: (_, record) => {
        const canDownload = record.uploadStatus === "done";
        const deleteTitle =
          record.uploadStatus === "uploading"
            ? "アップロードを中止し、この行を削除しますか？"
            : "この資料を削除しますか？";
        return (
          <Space size="small" wrap>
            <Button
              type="link"
              size="small"
              icon={<DownloadOutlined />}
              disabled={!canDownload}
              href={
                canDownload
                  ? `/api/hl-surveys/${encodeURIComponent(record.id)}/download`
                  : undefined
              }
            >
              ダウンロード
            </Button>
            {record.isSystemSeed === true ? (
              <Button type="link" size="small" danger disabled icon={<DeleteOutlined />}>
                削除
              </Button>
            ) : (
              <Popconfirm
                title={deleteTitle}
                okText="削除"
                cancelText="キャンセル"
                okButtonProps={{ danger: true }}
                onConfirm={() => {
                  void handleDelete(record.id);
                }}
              >
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                  削除
                </Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <ConfigProvider locale={jaJP}>
      <div className="HlSurveysDocumentsView">
        <div className={toolbarBlockClass}>
          <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 16 }}>
            調査データ
          </Typography.Title>
          <div className="flex w-full flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:gap-3">
            <div className="w-full shrink-0 md:w-[240px]">
              <Select<SurveyListStreamFilter>
                className="w-full"
                value={surveyStreamFilter}
                options={[
                  { value: "all", label: "すべて" },
                  { value: "hl_manager", label: "HL（施設長）" },
                  { value: "facility_staff", label: "施設スタッフ" },
                ]}
                onChange={(v) => {
                  const next = v;
                  setSurveyStreamFilter(next);
                  void loadPage(1, pageSize, {
                    fileNameQuery,
                    dateRange,
                    surveyStream: next,
                  });
                }}
              />
            </div>
            <div className="w-full min-w-0 md:max-w-[360px] md:flex-1">
              <Input.Search
                allowClear
                placeholder="ファイル名で検索"
                className="w-full"
                value={fileNameQuery}
                onChange={(e) => {
                  setFileNameQuery(e.target.value);
                }}
                onClear={() => {
                  setFileNameQuery("");
                  void loadPage(1, pageSize, {
                    fileNameQuery: "",
                    dateRange,
                    surveyStream: surveyStreamFilter,
                  });
                }}
                onSearch={(value) => {
                  setFileNameQuery(value);
                  void loadPage(1, pageSize, {
                    fileNameQuery: value,
                    dateRange,
                    surveyStream: surveyStreamFilter,
                  });
                }}
              />
            </div>
            <div className="w-full shrink-0 md:w-[280px]">
              <RangePicker
                allowClear
                placeholder={["開始日", "終了日"]}
                className="w-full"
                style={{ width: "100%" }}
                value={dateRange}
                onChange={(dates) => {
                  const nextRange =
                    dates !== null && dates[0] !== null && dates[1] !== null
                      ? ([dates[0], dates[1]] as [Dayjs, Dayjs])
                      : null;
                  setDateRange(nextRange);
                  void loadPage(1, pageSize, {
                    fileNameQuery,
                    dateRange: nextRange,
                    surveyStream: surveyStreamFilter,
                  });
                }}
              />
            </div>
          </div>
        </div>
        <div className="HlSurveysDocumentsView__tableActions mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="w-full min-w-0 sm:max-w-[320px]">
            <Select<SurveyDocumentStream>
              className="w-full"
              value={uploadSurveyStream}
              options={[
                { value: "hl_manager", label: "HL（施設長）アンケートとして追加" },
                { value: "facility_staff", label: "施設スタッフアンケートとして追加" },
              ]}
              onChange={(v) => {
                setUploadSurveyStream(v);
              }}
            />
          </div>
          <Space wrap className="w-full justify-end sm:w-auto">
            <Button href="/api/hl-surveys/template" icon={<DownloadOutlined />}>
              テンプレートCSV
            </Button>
            <Upload accept=".csv" maxCount={1} showUploadList={false} customRequest={handleUpload}>
              <Button type="primary" icon={<UploadOutlined />}>
                CSVをアップロード
              </Button>
            </Upload>
          </Space>
        </div>
        <Table<HlSurveyDocumentRow>
          className="HlSurveysDocumentsView__table"
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={items}
          tableLayout="fixed"
          scroll={{ x: 1336 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50],
            showTotal: (t) => `全 ${t} 件`,
            onChange: (nextPage, nextPageSize) => {
              fetchCurrent(nextPage, nextPageSize ?? pageSize);
            },
          }}
        />
      </div>
    </ConfigProvider>
  );
}

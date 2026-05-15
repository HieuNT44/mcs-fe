"use server";

import fs from "node:fs/promises";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/features/auth/server";
import type { ActionResult } from "@/features/auth/types";

import {
  HL_SURVEY_MAX_UPLOAD_BYTES,
  HL_SURVEY_TABLE_MAX_DATA_ROWS,
  HL_SURVEY_UPLOAD_CHUNK_BYTES,
} from "../hl-survey-upload-constants";
import type { HlSurveyDocumentRecord, HlSurveyDocumentTableRow, SurveyDocumentStream } from "../types";
import {
  hlSurveyFilePath,
  hlSurveyPartPath,
  readHlSurveyManifest,
  removeHlSurveyPhysicalFiles,
  sortDocumentsNewestFirst,
  writeHlSurveyManifest,
} from "../server/document-store";
import { loadHlSurveyDocumentTableFromDisk } from "../server/load-hl-survey-document-table";
import { parseHlSurveyDelimitedTable } from "../server/parse-hl-survey-delimited";
import { decodeHlSurveyCsvBytes } from "../server/decode-hl-survey-csv-bytes";

const HL_SURVEYS_PAGE = "/hl-surveys";

function revalidateHlSurveyUi(documentId?: string): void {
  revalidatePath(HL_SURVEYS_PAGE);
  if (documentId !== undefined && documentId !== "") {
    revalidatePath(`${HL_SURVEYS_PAGE}/${documentId}`);
  }
}

function isExecutive(user: Awaited<ReturnType<typeof getCurrentUser>>): user is NonNullable<
  typeof user
> & {
  accessLevel: 0;
} {
  return user !== null && user.accessLevel === 0;
}

export type HlSurveyDocumentRow = HlSurveyDocumentRecord;

export async function listHlSurveyDocumentsPageAction(input: {
  page: number;
  pageSize: number;
  /** Case-insensitive substring match on `displayName`. */
  fileNameQuery?: string;
  /** Inclusive lower bound (ISO 8601). */
  uploadedFromIso?: string;
  /** Inclusive upper bound (ISO 8601). */
  uploadedToIso?: string;
  /** When set and not `all`, keep only that survey stream. */
  surveyStream?: "all" | SurveyDocumentStream;
}): Promise<
  ActionResult<{
    items: HlSurveyDocumentRow[];
    total: number;
    page: number;
    pageSize: number;
  }>
> {
  const user = await getCurrentUser();
  if (!isExecutive(user)) {
    return { ok: false, message: "この操作は最大権限のユーザーのみ利用できます。" };
  }
  const page = Math.max(1, Math.floor(input.page));
  const pageSize = Math.min(100, Math.max(1, Math.floor(input.pageSize)));
  const manifest = await readHlSurveyManifest();
  let docs = sortDocumentsNewestFirst(manifest.documents);

  const q = input.fileNameQuery?.trim();
  if (q) {
    const lower = q.toLowerCase();
    docs = docs.filter((d) => d.displayName.toLowerCase().includes(lower));
  }

  const fromIso = input.uploadedFromIso?.trim();
  const toIso = input.uploadedToIso?.trim();
  if (fromIso && toIso) {
    const fromMs = new Date(fromIso).getTime();
    const toMs = new Date(toIso).getTime();
    if (!Number.isNaN(fromMs) && !Number.isNaN(toMs)) {
      docs = docs.filter((d) => {
        const t = new Date(d.uploadedAt).getTime();
        return !Number.isNaN(t) && t >= fromMs && t <= toMs;
      });
    }
  }

  const stream = input.surveyStream;
  if (stream !== undefined && stream !== "all") {
    docs = docs.filter((d) => d.surveyStream === stream);
  }

  const total = docs.length;
  const start = (page - 1) * pageSize;
  const items = docs.slice(start, start + pageSize);
  return { ok: true, data: { items, total, page, pageSize } };
}

export async function deleteHlSurveyDocumentAction(
  documentId: string,
): Promise<ActionResult<{ deleted: true }>> {
  const user = await getCurrentUser();
  if (!isExecutive(user)) {
    return { ok: false, message: "この操作は最大権限のユーザーのみ利用できます。" };
  }
  const trimmedId = documentId.trim();
  if (trimmedId === "" || trimmedId.includes("/") || trimmedId.includes("..")) {
    return { ok: false, message: "無効なドキュメントIDです。" };
  }
  const manifest = await readHlSurveyManifest();
  const idx = manifest.documents.findIndex((d) => d.id === trimmedId);
  if (idx === -1) {
    return { ok: false, message: "資料が見つかりません。" };
  }
  const doc = manifest.documents[idx];
  if (doc.isSystemSeed === true) {
    return { ok: false, message: "システム付属の資料は削除できません。" };
  }
  await removeHlSurveyPhysicalFiles(doc);
  manifest.documents.splice(idx, 1);
  await writeHlSurveyManifest(manifest);
  revalidateHlSurveyUi(trimmedId);
  return { ok: true, data: { deleted: true } };
}

export async function initHlSurveyChunkedUploadAction(input: {
  displayName: string;
  totalBytes: number;
  totalChunks: number;
  surveyStream?: SurveyDocumentStream;
}): Promise<ActionResult<{ documentId: string }>> {
  const user = await getCurrentUser();
  if (!isExecutive(user)) {
    return { ok: false, message: "この操作は最大権限のユーザーのみ利用できます。" };
  }
  const displayName = input.displayName.trim();
  if (!displayName.toLowerCase().endsWith(".csv")) {
    return { ok: false, message: "CSVファイルのみアップロードできます。" };
  }
  const totalBytes = Math.floor(input.totalBytes);
  if (totalBytes < 1 || totalBytes > HL_SURVEY_MAX_UPLOAD_BYTES) {
    return { ok: false, message: "ファイルサイズが無効です（1B〜20MB）。" };
  }
  const totalChunks = Math.floor(input.totalChunks);
  const expectedChunks = Math.ceil(totalBytes / HL_SURVEY_UPLOAD_CHUNK_BYTES);
  if (totalChunks < 1 || totalChunks !== expectedChunks) {
    return { ok: false, message: "チャンク数が無効です。" };
  }
  const id = `hl-${crypto.randomUUID()}`;
  const storedFileName = `${id}.csv`;
  const partPath = hlSurveyPartPath(storedFileName);
  await fs.writeFile(partPath, Buffer.alloc(0));
  const now = new Date();
  const uploadedAt = now.toISOString();
  const documentDate = uploadedAt.slice(0, 10);
  const manifest = await readHlSurveyManifest();
  const surveyStream: SurveyDocumentStream =
    input.surveyStream === "facility_staff" ? "facility_staff" : "hl_manager";
  const record: HlSurveyDocumentRecord = {
    id,
    displayName,
    storedFileName,
    documentDate,
    respondentCount: 0,
    uploadedAt,
    uploadStatus: "uploading",
    uploadedByUserId: user.id,
    uploadedByDisplayName: user.fullName.trim() || user.email,
    uploadExpectedBytes: totalBytes,
    uploadTotalChunks: totalChunks,
    surveyStream,
    isSystemSeed: false,
  };
  manifest.documents.push(record);
  await writeHlSurveyManifest(manifest);
  revalidateHlSurveyUi(id);
  return { ok: true, data: { documentId: id } };
}

export async function finalizeHlSurveyChunkedUploadAction(input: {
  documentId: string;
}): Promise<ActionResult<{ documentId: string }>> {
  const user = await getCurrentUser();
  if (!isExecutive(user)) {
    return { ok: false, message: "この操作は最大権限のユーザーのみ利用できます。" };
  }
  const documentId = input.documentId.trim();
  if (documentId === "" || documentId.includes("/") || documentId.includes("..")) {
    return { ok: false, message: "無効なドキュメントIDです。" };
  }
  const manifest = await readHlSurveyManifest();
  const idx = manifest.documents.findIndex((d) => d.id === documentId);
  if (idx === -1) {
    return { ok: false, message: "資料が見つかりません。" };
  }
  const doc = manifest.documents[idx];
  if (doc.uploadStatus !== "uploading") {
    return { ok: false, message: "この資料はアップロード完了済みです。" };
  }
  const expected = doc.uploadExpectedBytes;
  if (expected === undefined) {
    return { ok: false, message: "アップロード情報が不正です。" };
  }
  const partPath = hlSurveyPartPath(doc.storedFileName);
  const csvPath = hlSurveyFilePath(doc.storedFileName);
  let size = 0;
  try {
    const st = await fs.stat(partPath);
    size = st.size;
  } catch {
    doc.uploadStatus = "failed";
    doc.uploadStatusErrorMessage = "パートファイルが見つかりません。";
    manifest.documents[idx] = doc;
    await writeHlSurveyManifest(manifest);
    revalidateHlSurveyUi(documentId);
    return { ok: false, message: "アップロードデータが見つかりません。" };
  }
  if (size !== expected) {
    doc.uploadStatus = "failed";
    doc.uploadStatusErrorMessage = `想定サイズ ${String(expected)} バイトに対し、実際は ${String(size)} バイトでした。`;
    manifest.documents[idx] = doc;
    await writeHlSurveyManifest(manifest);
    await fs.unlink(partPath).catch(() => {
      /* ignore */
    });
    revalidateHlSurveyUi(documentId);
    return { ok: false, message: "ファイルサイズが一致しません。もう一度お試しください。" };
  }
  const raw = decodeHlSurveyCsvBytes(await fs.readFile(partPath));
  const parsed = parseHlSurveyDelimitedTable(raw, { maxDataRows: HL_SURVEY_TABLE_MAX_DATA_ROWS });
  if (parsed.headers.length === 0) {
    doc.uploadStatus = "failed";
    doc.uploadStatusErrorMessage = "CSVの列を認識できませんでした。";
    manifest.documents[idx] = doc;
    await writeHlSurveyManifest(manifest);
    await fs.unlink(partPath).catch(() => {
      /* ignore */
    });
    revalidateHlSurveyUi(documentId);
    return { ok: false, message: "CSVの列を認識できませんでした。" };
  }
  const respondentCount = parsed.totalDataRows;
  await fs.rename(partPath, csvPath);
  doc.uploadStatus = "done";
  doc.respondentCount = respondentCount;
  doc.uploadStatusErrorMessage = undefined;
  doc.uploadExpectedBytes = undefined;
  doc.uploadTotalChunks = undefined;
  manifest.documents[idx] = doc;
  await writeHlSurveyManifest(manifest);
  revalidateHlSurveyUi(documentId);
  return { ok: true, data: { documentId } };
}

export async function abortHlSurveyChunkedUploadAction(input: {
  documentId: string;
  message?: string;
}): Promise<ActionResult<{ aborted: true }>> {
  const user = await getCurrentUser();
  if (!isExecutive(user)) {
    return { ok: false, message: "この操作は最大権限のユーザーのみ利用できます。" };
  }
  const documentId = input.documentId.trim();
  if (documentId === "" || documentId.includes("/") || documentId.includes("..")) {
    return { ok: false, message: "無効なドキュメントIDです。" };
  }
  const manifest = await readHlSurveyManifest();
  const idx = manifest.documents.findIndex((d) => d.id === documentId);
  if (idx === -1) {
    return { ok: false, message: "資料が見つかりません。" };
  }
  const doc = manifest.documents[idx];
  if (doc.isSystemSeed === true) {
    return { ok: false, message: "この資料は中止できません。" };
  }
  if (doc.uploadStatus !== "uploading") {
    return { ok: true, data: { aborted: true } };
  }
  doc.uploadStatus = "failed";
  doc.uploadStatusErrorMessage = input.message?.trim() || "アップロードが中止されました。";
  await fs.unlink(hlSurveyPartPath(doc.storedFileName)).catch(() => {
    /* ignore */
  });
  manifest.documents[idx] = doc;
  await writeHlSurveyManifest(manifest);
  revalidateHlSurveyUi(documentId);
  return { ok: true, data: { aborted: true } };
}

export async function getHlSurveyDocumentTableAction(documentId: string): Promise<
  ActionResult<{
    documentId: string;
    displayName: string;
    surveyStream: SurveyDocumentStream;
    columnKeys: string[];
    columnTitles: string[];
    rows: HlSurveyDocumentTableRow[];
    truncated: boolean;
    totalDataRows: number;
    returnedRowCount: number;
  }>
> {
  const user = await getCurrentUser();
  if (!isExecutive(user)) {
    return { ok: false, message: "この操作は最大権限のユーザーのみ利用できます。" };
  }
  const id = documentId.trim();
  if (id === "" || id.includes("/") || id.includes("..")) {
    return { ok: false, message: "無効なドキュメントIDです。" };
  }
  const manifest = await readHlSurveyManifest();
  const doc = manifest.documents.find((d) => d.id === id);
  if (doc === undefined) {
    return { ok: false, message: "資料が見つかりません。" };
  }
  const loaded = await loadHlSurveyDocumentTableFromDisk(doc);
  if (!loaded.ok) {
    return loaded;
  }
  const d = loaded.data;
  return {
    ok: true,
    data: {
      documentId: id,
      displayName: d.displayName,
      surveyStream: d.surveyStream,
      columnKeys: d.columnKeys,
      columnTitles: d.columnTitles,
      rows: d.rows,
      truncated: d.truncated,
      totalDataRows: d.totalDataRows,
      returnedRowCount: d.returnedRowCount,
    },
  };
}

import "server-only";

import fs from "node:fs/promises";

import type {
  HlSurveyDocumentRecord,
  HlSurveyDocumentTableRow,
  LoadHlSurveyTableResult,
} from "../types";
import { HL_SURVEY_MAX_UPLOAD_BYTES, HL_SURVEY_TABLE_MAX_DATA_ROWS } from "../hl-survey-upload-constants";
import { decodeHlSurveyCsvBytes } from "./decode-hl-survey-csv-bytes";
import { hlSurveyFilePath } from "./document-store";
import { parseHlSurveyDelimitedTable } from "./parse-hl-survey-delimited";

/**
 * Reads a finished survey CSV from disk and maps it to keyed table rows.
 * Shared by executive detail view and division dashboard aggregations.
 */
export async function loadHlSurveyDocumentTableFromDisk(
  doc: HlSurveyDocumentRecord,
): Promise<LoadHlSurveyTableResult> {
  if (doc.uploadStatus !== "done") {
    return { ok: false, message: "この資料はまだ表示できません。" };
  }
  let buf: Buffer;
  try {
    buf = await fs.readFile(hlSurveyFilePath(doc.storedFileName));
  } catch {
    return { ok: false, message: "ファイルが見つかりません。" };
  }
  if (buf.length > HL_SURVEY_MAX_UPLOAD_BYTES) {
    return { ok: false, message: "ファイルが大きすぎて表示できません。" };
  }
  const raw = decodeHlSurveyCsvBytes(buf);
  const parsed = parseHlSurveyDelimitedTable(raw, { maxDataRows: HL_SURVEY_TABLE_MAX_DATA_ROWS });
  if (parsed.headers.length === 0) {
    return { ok: false, message: "ファイルの内容を解析できませんでした。" };
  }
  const columnKeys = parsed.headers.map((_, i) => `c${String(i)}`);
  const rows: HlSurveyDocumentTableRow[] = parsed.rows.map((cells) => {
    const row: HlSurveyDocumentTableRow = {};
    for (let i = 0; i < columnKeys.length; i += 1) {
      const key = columnKeys[i];
      const cell = cells[i];
      if (key !== undefined) {
        row[key] = cell ?? "";
      }
    }
    return row;
  });
  return {
    ok: true,
    data: {
      documentId: doc.id,
      displayName: doc.displayName,
      documentDate: doc.documentDate,
      surveyStream: doc.surveyStream,
      columnKeys,
      columnTitles: parsed.headers,
      rows,
      truncated: parsed.truncated,
      totalDataRows: parsed.totalDataRows,
      returnedRowCount: rows.length,
    },
  };
}

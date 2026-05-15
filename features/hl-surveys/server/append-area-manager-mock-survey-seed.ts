import "server-only";

import fs from "node:fs/promises";

import type { HlSurveyDocumentTableRow, HlSurveyLoadedTable, SurveyDocumentStream } from "../types";
import { HL_SURVEY_TABLE_MAX_DATA_ROWS } from "../hl-survey-upload-constants";
import { decodeHlSurveyCsvBytes } from "./decode-hl-survey-csv-bytes";
import { hlSurveyFilePath } from "./document-store";
import { parseHlSurveyDelimitedTable } from "./parse-hl-survey-delimited";

const MOCK_HL_FILE = "mock-area-tokyo-kanagawa-1-hl.csv";
const MOCK_STAFF_FILE = "mock-area-tokyo-kanagawa-1-staff.csv";
const MOCK_STAFF_PREVIOUS_FILE = "mock-area-tokyo-kanagawa-1-staff-previous.csv";

function buildLoadedTableFromParsed(
  parsed: { headers: string[]; rows: string[][]; truncated: boolean; totalDataRows: number },
  meta: {
    documentId: string;
    displayName: string;
    documentDate: string;
    surveyStream: SurveyDocumentStream;
  },
): HlSurveyLoadedTable {
  const columnKeys = parsed.headers.map((_, i) => `c${String(i)}`);
  const rows: HlSurveyDocumentTableRow[] = parsed.rows.map((cells) => {
    const row: HlSurveyDocumentTableRow = {};
    for (let i = 0; i < columnKeys.length; i += 1) {
      const key = columnKeys[i];
      if (key !== undefined) {
        row[key] = cells[i] ?? "";
      }
    }
    return row;
  });
  return {
    ...meta,
    columnKeys,
    columnTitles: parsed.headers,
    rows,
    truncated: parsed.truncated,
    totalDataRows: rows.length,
    returnedRowCount: rows.length,
  };
}

async function tryParseMockTable(
  storedFileName: string,
  meta: {
    documentId: string;
    displayName: string;
    documentDate: string;
    surveyStream: SurveyDocumentStream;
  },
): Promise<HlSurveyLoadedTable | null> {
  try {
    const buf = await fs.readFile(hlSurveyFilePath(storedFileName));
    const raw = decodeHlSurveyCsvBytes(buf);
    const parsed = parseHlSurveyDelimitedTable(raw, { maxDataRows: HL_SURVEY_TABLE_MAX_DATA_ROWS });
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      return null;
    }
    return buildLoadedTableFromParsed(parsed, meta);
  } catch {
    return null;
  }
}

function columnLayoutsMatch(a: HlSurveyLoadedTable, b: HlSurveyLoadedTable): boolean {
  if (a.columnKeys.length !== b.columnKeys.length) {
    return false;
  }
  for (let i = 0; i < a.columnTitles.length; i += 1) {
    if (a.columnTitles[i] !== b.columnTitles[i]) {
      return false;
    }
  }
  return true;
}

function mergeSurveyTables(
  base: HlSurveyLoadedTable | null,
  extra: HlSurveyLoadedTable | null,
): { merged: HlSurveyLoadedTable | null; appended: boolean } {
  if (extra === null || extra.rows.length === 0) {
    return { merged: base, appended: false };
  }
  if (base === null) {
    return { merged: extra, appended: true };
  }
  if (!columnLayoutsMatch(base, extra)) {
    return { merged: base, appended: false };
  }
  const rows = [...base.rows, ...extra.rows];
  return {
    merged: {
      ...base,
      rows,
      returnedRowCount: rows.length,
      totalDataRows: rows.length,
      truncated: base.truncated || extra.truncated,
    },
    appended: true,
  };
}

/** Subset of the division/area dashboard bundle fields this helper mutates. */
export type AreaManagerMockSurveyBundleTarget = {
  hlTable: HlSurveyLoadedTable | null;
  staffTable: HlSurveyLoadedTable | null;
  staffTablePrevious?: HlSurveyLoadedTable | null;
};

/**
 * Merges shipped mock HL + staff CSV rows (東京・神奈川第1 / four facilities) into the
 * area-manager dashboard bundle. Same column layouts as division seed CSVs.
 */
export async function appendAreaManagerMockSurveySeed(bundle: AreaManagerMockSurveyBundleTarget): Promise<void> {
  const hlMock = await tryParseMockTable(MOCK_HL_FILE, {
    documentId: "mock-seed-area-tk1-hl",
    displayName: "【モック】HL（東京・神奈川第1・4施設）",
    documentDate: "2026-02-01",
    surveyStream: "hl_manager",
  });
  const staffMock = await tryParseMockTable(MOCK_STAFF_FILE, {
    documentId: "mock-seed-area-tk1-staff",
    displayName: "【モック】施設スタッフ（東京・神奈川第1・4施設）",
    documentDate: "2026-02-01",
    surveyStream: "facility_staff",
  });

  const hlMerge = mergeSurveyTables(bundle.hlTable, hlMock);
  if (hlMerge.merged !== null) {
    bundle.hlTable = hlMerge.merged;
  }
  const staffMerge = mergeSurveyTables(bundle.staffTable, staffMock);
  if (staffMerge.merged !== null) {
    bundle.staffTable = staffMerge.merged;
  }
}

/**
 * Loads a prior-period staff mock (江戸川鹿骨 only) for homucho period-over-period panels.
 * Intentionally not merged into the main staff table.
 */
export async function appendHomuchoFacilityStaffPreviousSeed(
  bundle: AreaManagerMockSurveyBundleTarget,
): Promise<void> {
  const staffPrevMock = await tryParseMockTable(MOCK_STAFF_PREVIOUS_FILE, {
    documentId: "mock-seed-area-tk1-staff-prev",
    displayName: "【モック】施設スタッフ前回（江戸川鹿骨）",
    documentDate: "2025-11-01",
    surveyStream: "facility_staff",
  });
  if (staffPrevMock !== null) {
    bundle.staffTablePrevious = staffPrevMock;
  }
}

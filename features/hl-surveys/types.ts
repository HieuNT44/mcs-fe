export type HlSurveyUploadStatus = "done" | "uploading" | "failed";

/** Parallel survey pipelines shown on the survey-documents list. */
export type SurveyDocumentStream = "hl_manager" | "facility_staff";

export type HlSurveyDocumentRecord = {
  id: string;
  displayName: string;
  storedFileName: string;
  /** YYYY-MM-DD survey batch date (optional display; uploads use uploadedAt for “upload date”). */
  documentDate: string;
  respondentCount: number;
  /** ISO 8601 — used as “アップロード日時” in the UI. */
  uploadedAt: string;
  uploadStatus: HlSurveyUploadStatus;
  uploadedByUserId: string;
  uploadedByDisplayName: string;
  uploadStatusErrorMessage?: string;
  /** Expected full file size while status is uploading (bytes). */
  uploadExpectedBytes?: number;
  /** Total chunk count agreed at init (sequential append protocol). */
  uploadTotalChunks?: number;
  /** HL / 施設長 vs 施設スタッフ staff survey. */
  surveyStream: SurveyDocumentStream;
  /** When true, delete is blocked (seed data shipped with the app). */
  isSystemSeed?: boolean;
};

export type HlSurveyDocumentTableRow = Record<string, string>;

export type HlSurveyManifest = {
  documents: HlSurveyDocumentRecord[];
};

/** Parsed survey table returned to UI (HL detail + division dashboard). */
export type HlSurveyLoadedTable = {
  documentId: string;
  displayName: string;
  documentDate: string;
  surveyStream: SurveyDocumentStream;
  columnKeys: string[];
  columnTitles: string[];
  rows: HlSurveyDocumentTableRow[];
  truncated: boolean;
  totalDataRows: number;
  returnedRowCount: number;
};

export type LoadHlSurveyTableFailure = { ok: false; message: string };
export type LoadHlSurveyTableSuccess = { ok: true; data: HlSurveyLoadedTable };
export type LoadHlSurveyTableResult = LoadHlSurveyTableFailure | LoadHlSurveyTableSuccess;

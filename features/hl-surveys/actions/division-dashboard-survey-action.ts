"use server";

import { getCurrentUser } from "@/features/auth/server";
import type { ActionResult } from "@/features/auth/types";

import type { HlSurveyLoadedTable, SurveyDocumentStream } from "../types";
import { readHlSurveyManifest, sortDocumentsNewestFirst } from "../server/document-store";
import { loadHlSurveyDocumentTableFromDisk } from "../server/load-hl-survey-document-table";
import {
  appendAreaManagerMockSurveySeed,
  appendHomuchoFacilityStaffPreviousSeed,
} from "../server/append-area-manager-mock-survey-seed";

export type DivisionDashboardDocMeta = {
  id: string;
  displayName: string;
  documentDate: string;
  surveyStream: SurveyDocumentStream;
  respondentCount: number;
};

export type DivisionDashboardSurveyBundle = {
  hlDocuments: DivisionDashboardDocMeta[];
  staffDocuments: DivisionDashboardDocMeta[];
  hlTable: HlSurveyLoadedTable | null;
  /** Second-newest HL manager survey (same shape as `hlTable`), for period-over-period badges. */
  hlTablePrevious: HlSurveyLoadedTable | null;
  staffTable: HlSurveyLoadedTable | null;
  /** Second-newest facility staff survey (same shape as `staffTable`), for period-over-period badges. */
  staffTablePrevious: HlSurveyLoadedTable | null;
  warnings: string[];
};

function canReadDivisionSurveyDashboard(user: Awaited<ReturnType<typeof getCurrentUser>>): boolean {
  return user !== null && (user.accessLevel === 0 || user.accessLevel === 1);
}

function canReadAreaManagerSurveyDashboard(user: Awaited<ReturnType<typeof getCurrentUser>>): boolean {
  return user !== null && user.accessLevel === 2;
}

function canReadHomuchoSurveyDashboard(user: Awaited<ReturnType<typeof getCurrentUser>>): boolean {
  return user !== null && user.accessLevel === 3;
}

function canReadSurveyDocumentById(user: Awaited<ReturnType<typeof getCurrentUser>>): boolean {
  return (
    user !== null &&
    (user.accessLevel === 0 || user.accessLevel === 1 || user.accessLevel === 2 || user.accessLevel === 3)
  );
}

function toMeta(doc: {
  id: string;
  displayName: string;
  documentDate: string;
  surveyStream: SurveyDocumentStream;
  respondentCount: number;
}): DivisionDashboardDocMeta {
  return {
    id: doc.id,
    displayName: doc.displayName,
    documentDate: doc.documentDate,
    surveyStream: doc.surveyStream,
    respondentCount: doc.respondentCount,
  };
}

async function loadDivisionSurveyBundleData(): Promise<DivisionDashboardSurveyBundle> {
  const manifest = await readHlSurveyManifest();
  const done = manifest.documents.filter((d) => d.uploadStatus === "done");
  const hlDocs = sortDocumentsNewestFirst(done.filter((d) => d.surveyStream === "hl_manager"));
  const staffDocs = sortDocumentsNewestFirst(done.filter((d) => d.surveyStream === "facility_staff"));

  const warnings: string[] = [];
  let hlTable: HlSurveyLoadedTable | null = null;
  let hlTablePrevious: HlSurveyLoadedTable | null = null;
  let staffTable: HlSurveyLoadedTable | null = null;
  let staffTablePrevious: HlSurveyLoadedTable | null = null;

  const hlDoc = hlDocs[0];
  const hlDocPrevious = hlDocs[1];
  const staffDoc = staffDocs[0];
  const staffDocPrevious = staffDocs[1];

  if (hlDoc === undefined) {
    warnings.push("ホーム長（HL）アンケートの資料が見つかりません。");
  } else {
    const loaded = await loadHlSurveyDocumentTableFromDisk(hlDoc);
    if (!loaded.ok) {
      warnings.push(loaded.message);
    } else {
      hlTable = loaded.data;
    }
  }

  if (hlDocPrevious !== undefined && hlTable !== null) {
    const loadedPrev = await loadHlSurveyDocumentTableFromDisk(hlDocPrevious);
    if (!loadedPrev.ok) {
      warnings.push(`前回HL資料の読込に失敗しました: ${loadedPrev.message}`);
    } else {
      hlTablePrevious = loadedPrev.data;
    }
  }

  if (staffDoc === undefined) {
    warnings.push("施設スタッフアンケートの資料が見つかりません。");
  } else {
    const loaded = await loadHlSurveyDocumentTableFromDisk(staffDoc);
    if (!loaded.ok) {
      warnings.push(loaded.message);
    } else {
      staffTable = loaded.data;
    }
  }

  if (staffDocPrevious !== undefined && staffTable !== null) {
    const loadedStaffPrev = await loadHlSurveyDocumentTableFromDisk(staffDocPrevious);
    if (!loadedStaffPrev.ok) {
      warnings.push(`前回施設スタッフ資料の読込に失敗しました: ${loadedStaffPrev.message}`);
    } else {
      staffTablePrevious = loadedStaffPrev.data;
    }
  }

  return {
    hlDocuments: hlDocs.map(toMeta),
    staffDocuments: staffDocs.map(toMeta),
    hlTable,
    hlTablePrevious,
    staffTable,
    staffTablePrevious,
    warnings,
  };
}

/**
 * Loads latest HL manager + facility staff survey tables for the division dashboard.
 */
export async function getDivisionDashboardSurveyBundleAction(): Promise<
  ActionResult<DivisionDashboardSurveyBundle>
> {
  const user = await getCurrentUser();
  if (!canReadDivisionSurveyDashboard(user)) {
    return { ok: false, message: "この操作は全社・事業部アカウントのみ利用できます。" };
  }
  const data = await loadDivisionSurveyBundleData();
  return { ok: true, data };
}

/**
 * Same survey bundle as the division dashboard, for area-manager (access level 2) dashboards.
 */
export async function getAreaManagerDashboardSurveyBundleAction(): Promise<
  ActionResult<DivisionDashboardSurveyBundle>
> {
  const user = await getCurrentUser();
  if (!canReadAreaManagerSurveyDashboard(user)) {
    return { ok: false, message: "この操作はエリア担当アカウントのみ利用できます。" };
  }
  const data = await loadDivisionSurveyBundleData();
  await appendAreaManagerMockSurveySeed(data);
  return { ok: true, data };
}

/**
 * Same survey bundle as the area dashboard, for homucho / facility-lead (access level 3) dashboards.
 */
export async function getHomuchoDashboardSurveyBundleAction(): Promise<
  ActionResult<DivisionDashboardSurveyBundle>
> {
  const user = await getCurrentUser();
  if (!canReadHomuchoSurveyDashboard(user)) {
    return { ok: false, message: "この操作は施設（ホーム長）アカウントのみ利用できます。" };
  }
  const data = await loadDivisionSurveyBundleData();
  await appendAreaManagerMockSurveySeed(data);
  await appendHomuchoFacilityStaffPreviousSeed(data);
  return { ok: true, data };
}

/** Reload a single survey CSV when the user switches batch on the division or area dashboard. */
export async function getDivisionSurveyTableByDocumentIdAction(
  documentId: string,
): Promise<ActionResult<HlSurveyLoadedTable>> {
  const user = await getCurrentUser();
  if (!canReadSurveyDocumentById(user)) {
    return { ok: false, message: "この操作を行う権限がありません。" };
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
  return loadHlSurveyDocumentTableFromDisk(doc);
}

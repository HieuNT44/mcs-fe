import "server-only";

import fs from "node:fs/promises";
import path from "node:path";

import { z } from "zod";

import type { HlSurveyManifest, HlSurveyDocumentRecord } from "../types";

export const HL_SURVEYS_ROOT = path.join(process.cwd(), "data", "hl-surveys");
const FILES_DIR = path.join(HL_SURVEYS_ROOT, "files");
const MANIFEST_PATH = path.join(HL_SURVEYS_ROOT, "manifest.json");
const TEMPLATE_PATH = path.join(HL_SURVEYS_ROOT, "template", "hl-survey-template.csv");

const uploadStatusSchema = z.enum(["done", "uploading", "failed"]);

const documentSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  storedFileName: z.string(),
  documentDate: z.string(),
  respondentCount: z.number().int().nonnegative(),
  uploadedAt: z.string(),
  uploadStatus: uploadStatusSchema.default("done"),
  uploadedByUserId: z.string().default(""),
  uploadedByDisplayName: z.string().default(""),
  uploadStatusErrorMessage: z.string().optional(),
  uploadExpectedBytes: z.number().int().nonnegative().optional(),
  uploadTotalChunks: z.number().int().nonnegative().optional(),
  surveyStream: z.enum(["hl_manager", "facility_staff"]).default("hl_manager"),
  isSystemSeed: z.boolean().optional(),
});

const manifestSchema = z.object({
  documents: z.array(documentSchema),
});

export async function readHlSurveyManifest(): Promise<HlSurveyManifest> {
  const raw = await fs.readFile(MANIFEST_PATH, "utf8");
  const parsed = manifestSchema.safeParse(JSON.parse(raw) as unknown);
  if (!parsed.success) {
    return { documents: [] };
  }
  return parsed.data;
}

export async function writeHlSurveyManifest(manifest: HlSurveyManifest): Promise<void> {
  const body = `${JSON.stringify(manifest, null, 2)}\n`;
  await fs.writeFile(MANIFEST_PATH, body, "utf8");
}

export function hlSurveyFilePath(storedFileName: string): string {
  return path.join(FILES_DIR, path.basename(storedFileName));
}

/** In-progress chunked upload payload (append-only). */
export function hlSurveyPartPath(storedFileName: string): string {
  const base = path.basename(storedFileName);
  return path.join(FILES_DIR, `${base}.part`);
}

export function hlSurveyTemplatePath(): string {
  return TEMPLATE_PATH;
}

export function estimateRespondentCountFromCsvUtf8(text: string): number {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 1) {
    return 0;
  }
  return Math.max(0, lines.length - 1);
}

export function sortDocumentsNewestFirst(docs: HlSurveyDocumentRecord[]): HlSurveyDocumentRecord[] {
  return [...docs].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : a.uploadedAt > b.uploadedAt ? -1 : 0));
}

export async function removeHlSurveyPhysicalFiles(doc: HlSurveyDocumentRecord): Promise<void> {
  const csvPath = hlSurveyFilePath(doc.storedFileName);
  const partPath = hlSurveyPartPath(doc.storedFileName);
  await fs.unlink(csvPath).catch(() => {
    /* missing */
  });
  await fs.unlink(partPath).catch(() => {
    /* missing */
  });
}

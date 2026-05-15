import fs from "node:fs/promises";

import { NextResponse } from "next/server";

import { getCurrentUser } from "@/features/auth/server";
import { HL_SURVEY_UPLOAD_CHUNK_BYTES } from "@/features/hl-surveys/hl-survey-upload-constants";
import {
  hlSurveyPartPath,
  readHlSurveyManifest,
} from "@/features/hl-surveys/server/document-store";

function chunkPayloadLength(totalBytes: number, totalChunks: number, chunkIndex: number): number {
  if (chunkIndex < 0 || chunkIndex >= totalChunks) {
    return -1;
  }
  if (chunkIndex === totalChunks - 1) {
    return totalBytes - chunkIndex * HL_SURVEY_UPLOAD_CHUNK_BYTES;
  }
  return HL_SURVEY_UPLOAD_CHUNK_BYTES;
}

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user || user.accessLevel !== 0) {
    return NextResponse.json({ ok: false, message: "権限がありません。" }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "リクエスト本文が不正です。" }, { status: 400 });
  }

  const documentId = String(formData.get("documentId") ?? "").trim();
  const chunkIndex = Number(formData.get("chunkIndex"));
  const totalChunks = Number(formData.get("totalChunks"));
  const chunk = formData.get("chunk");

  if (documentId === "" || documentId.includes("/") || documentId.includes("..")) {
    return NextResponse.json({ ok: false, message: "ドキュメントIDが不正です。" }, { status: 400 });
  }
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0) {
    return NextResponse.json({ ok: false, message: "チャンク番号が不正です。" }, { status: 400 });
  }
  if (!Number.isInteger(totalChunks) || totalChunks < 1) {
    return NextResponse.json({ ok: false, message: "チャンク総数が不正です。" }, { status: 400 });
  }
  if (!(chunk instanceof Blob)) {
    return NextResponse.json({ ok: false, message: "チャンクデータがありません。" }, { status: 400 });
  }

  const manifest = await readHlSurveyManifest();
  const doc = manifest.documents.find((d) => d.id === documentId);
  if (!doc) {
    return NextResponse.json({ ok: false, message: "資料が見つかりません。" }, { status: 404 });
  }
  if (doc.uploadStatus !== "uploading") {
    return NextResponse.json({ ok: false, message: "アップロード中ではありません。" }, { status: 409 });
  }
  const totalBytes = doc.uploadExpectedBytes;
  const expectedTotalChunks = doc.uploadTotalChunks;
  if (totalBytes === undefined || expectedTotalChunks === undefined) {
    return NextResponse.json({ ok: false, message: "アップロードセッションが不正です。" }, { status: 409 });
  }
  if (totalChunks !== expectedTotalChunks) {
    return NextResponse.json({ ok: false, message: "チャンク数が一致しません。" }, { status: 400 });
  }
  if (chunkIndex >= totalChunks) {
    return NextResponse.json({ ok: false, message: "チャンク番号が範囲外です。" }, { status: 400 });
  }

  const expectedLen = chunkPayloadLength(totalBytes, totalChunks, chunkIndex);
  if (expectedLen < 0 || chunk.size !== expectedLen) {
    return NextResponse.json(
      {
        ok: false,
        message: `チャンクサイズが一致しません（想定 ${String(expectedLen)} バイト、実際 ${String(chunk.size)} バイト）。`,
      },
      { status: 400 },
    );
  }

  const partPath = hlSurveyPartPath(doc.storedFileName);
  let currentSize = 0;
  try {
    const st = await fs.stat(partPath);
    currentSize = st.size;
  } catch {
    return NextResponse.json({ ok: false, message: "パートファイルが見つかりません。" }, { status: 409 });
  }

  const expectedOffset = chunkIndex * HL_SURVEY_UPLOAD_CHUNK_BYTES;
  if (currentSize !== expectedOffset) {
    return NextResponse.json(
      {
        ok: false,
        message: `チャンクの順序が不正です（現在 ${String(currentSize)} バイト、想定オフセット ${String(expectedOffset)} バイト）。`,
      },
      { status: 409 },
    );
  }

  const buffer = Buffer.from(await chunk.arrayBuffer());
  await fs.appendFile(partPath, buffer);

  return NextResponse.json({ ok: true });
}

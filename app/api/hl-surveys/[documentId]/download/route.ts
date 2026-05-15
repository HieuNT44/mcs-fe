import { readFile } from "node:fs/promises";

import { NextResponse } from "next/server";

import { getCurrentUser } from "@/features/auth/server";
import { hlSurveyFilePath, readHlSurveyManifest } from "@/features/hl-surveys/server/document-store";

function asciiFallbackFilename(displayName: string): string {
  const base = displayName.replace(/[^\w.-]+/g, "_").replace(/_+/g, "_").trim();
  const sliced = base.slice(0, 200);
  return sliced === "" ? "hl-survey.csv" : sliced;
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ documentId: string }> },
): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user || user.accessLevel !== 0) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const { documentId } = await ctx.params;
  const safeId = documentId.trim();
  if (safeId === "" || safeId.includes("/") || safeId.includes("..")) {
    return new NextResponse("Bad Request", { status: 400 });
  }
  const manifest = await readHlSurveyManifest();
  const doc = manifest.documents.find((d) => d.id === safeId);
  if (!doc) {
    return new NextResponse("Not Found", { status: 404 });
  }
  if (doc.uploadStatus !== "done") {
    return new NextResponse("Not Ready", { status: 409 });
  }
  let buf: Buffer;
  try {
    buf = await readFile(hlSurveyFilePath(doc.storedFileName));
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
  const asciiName = asciiFallbackFilename(doc.displayName);
  const utf8Star = encodeURIComponent(doc.displayName);
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${utf8Star}`,
    },
  });
}

import { readFile } from "node:fs/promises";

import { NextResponse } from "next/server";

import { getCurrentUser } from "@/features/auth/server";
import { hlSurveyTemplatePath } from "@/features/hl-surveys/server/document-store";

export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user || user.accessLevel !== 0) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const buf = await readFile(hlSurveyTemplatePath());
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="hl-survey-template.csv"',
    },
  });
}

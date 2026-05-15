import { notFound, redirect } from "next/navigation";

import { getHlSurveyDocumentTableAction } from "@/features/hl-surveys/actions/document-actions";
import { HlSurveyDocumentDetailView } from "@/features/hl-surveys";
import { readHlSurveyManifest } from "@/features/hl-surveys/server/document-store";
import { getCurrentUser } from "@/features/auth/server";
import { AppPageBreadcrumb } from "@/features/shell";

type PageProps = {
  params: Promise<{ documentId: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { documentId } = await params;
  const id = documentId.trim();
  const manifest = await readHlSurveyManifest();
  const doc = manifest.documents.find((d) => d.id === id);
  if (doc === undefined) {
    return { title: "調査データ" };
  }
  return { title: `${doc.displayName} — 回答一覧` };
}

export default async function HlSurveyDocumentDetailPage({ params }: PageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.accessLevel !== 0) {
    redirect("/dashboard");
  }
  const { documentId } = await params;
  const table = await getHlSurveyDocumentTableAction(documentId);
  if (!table.ok) {
    notFound();
  }

  return (
    <>
      <AppPageBreadcrumb
        parents={[{ label: "調査データ", href: "/hl-surveys" }]}
        currentPageLabel="回答一覧"
      />
      <HlSurveyDocumentDetailView initial={table.data} />
    </>
  );
}

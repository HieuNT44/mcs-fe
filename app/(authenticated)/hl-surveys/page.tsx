import { redirect } from "next/navigation";

import { listHlSurveyDocumentsPageAction } from "@/features/hl-surveys/actions/document-actions";
import { HlSurveysDocumentsView } from "@/features/hl-surveys";
import { getCurrentUser } from "@/features/auth/server";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "調査データ",
};

export default async function HlSurveysPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.accessLevel !== 0) {
    redirect("/dashboard");
  }
  const listResult = await listHlSurveyDocumentsPageAction({ page: 1, pageSize: 10 });
  const initial = listResult.ok
    ? listResult.data
    : { items: [], total: 0, page: 1, pageSize: 10 };

  return (
    <>
      <AppPageBreadcrumb currentPageLabel="調査データ" />
      <HlSurveysDocumentsView initial={initial} />
    </>
  );
}

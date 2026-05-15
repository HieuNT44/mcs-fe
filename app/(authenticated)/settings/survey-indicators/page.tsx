import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/server";
import { SurveyIndicatorThresholdSettingsView } from "@/features/hl-surveys";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "調査指標の閾値",
};

export default async function SurveyIndicatorThresholdSettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.accessLevel !== 0 && user.accessLevel !== 2 && user.accessLevel !== 3) {
    redirect("/dashboard");
  }

  const readOnly = user.accessLevel !== 0;
  const viewerPersona = user.accessLevel === 3 ? "homucho" : user.accessLevel === 2 ? "area" : "division";

  return (
    <>
      <AppPageBreadcrumb
        parents={[{ label: "設定", href: "/settings" }]}
        currentPageLabel="調査指標の閾値"
      />
      <SurveyIndicatorThresholdSettingsView readOnly={readOnly} viewerPersona={viewerPersona} />
    </>
  );
}

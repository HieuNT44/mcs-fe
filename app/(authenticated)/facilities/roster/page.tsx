import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/server";
import { CompanyFacilityRosterTable, facilityRoster27 } from "@/features/facilities";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "拠点・エリア一覧",
};

export default async function FacilitiesRosterPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.accessLevel !== 0) {
    redirect("/dashboard");
  }

  const { areas } = facilityRoster27;
  return (
    <>
      <AppPageBreadcrumb currentPageLabel="拠点・エリア一覧" />
      <CompanyFacilityRosterTable areas={areas} />
    </>
  );
}

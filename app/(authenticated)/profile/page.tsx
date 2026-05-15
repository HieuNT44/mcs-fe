import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/server";
import { ProfileOverviewView } from "@/features/profile";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "プロフィール",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <AppPageBreadcrumb currentPageLabel="プロフィール" />
      <ProfileOverviewView user={user} />
    </>
  );
}

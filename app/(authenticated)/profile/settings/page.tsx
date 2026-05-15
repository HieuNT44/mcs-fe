import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/server";
import { ProfileSettingsView } from "@/features/profile";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "プロフィール設定",
};

type ProfileSettingsPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

export default async function ProfileSettingsPage({ searchParams }: ProfileSettingsPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const sp = await searchParams;
  const defaultTabKey = sp.tab === "security" ? "security" : "profile";

  return (
    <>
      <AppPageBreadcrumb
        parents={[{ label: "プロフィール", href: "/profile" }]}
        currentPageLabel="プロフィール設定"
      />
      <ProfileSettingsView user={user} defaultTabKey={defaultTabKey} />
    </>
  );
}

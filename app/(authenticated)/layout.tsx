import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/actions/get-current-user";
import { AuthHydrator } from "@/features/auth/components/AuthHydrator";
import { AuthenticatedAppShell } from "@/features/shell";

export default async function AuthenticatedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <AuthHydrator user={user} />
      <AuthenticatedAppShell user={user}>{children}</AuthenticatedAppShell>
    </>
  );
}

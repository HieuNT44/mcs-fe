"use client";

import { Card, Tabs } from "antd";
import { useMemo } from "react";

import type { User } from "@/features/auth/types";

import { ProfileAccountTab } from "./profile-account-tab";
import { ProfileSecurityTab } from "./profile-security-tab";

export type ProfileSettingsViewProps = {
  user: User;
  /** Initial tab when opening `/profile/settings` (e.g. from toolbar buttons). */
  defaultTabKey?: "profile" | "security";
};

export function ProfileSettingsView({
  user,
  defaultTabKey = "profile",
}: ProfileSettingsViewProps) {
  const accountTabKey = useMemo(
    () =>
      [
        user.id,
        user.fullName,
        user.jobTitle ?? "",
        user.phone ?? "",
        user.contactEmail ?? "",
        user.address ?? "",
        user.updatedAt ?? "",
      ].join("|"),
    [user.id, user.fullName, user.jobTitle, user.phone, user.contactEmail, user.address, user.updatedAt],
  );

  const tabItems = useMemo(
    () => [
      {
        key: "profile",
        label: "基本情報",
        children: <ProfileAccountTab key={accountTabKey} user={user} />,
      },
      {
        key: "security",
        label: "パスワード変更",
        children: <ProfileSecurityTab />,
      },
    ],
    [user, accountTabKey],
  );

  return (
    <Card className="ProfileSettingsView w-full min-w-0 max-w-full">
      <Tabs
        key={defaultTabKey}
        defaultActiveKey={defaultTabKey}
        items={tabItems}
        size="middle"
      />
    </Card>
  );
}

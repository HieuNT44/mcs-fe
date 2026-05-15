import { BuildOutlined, DashboardOutlined, FileTextOutlined, SettingOutlined, UserOutlined } from "@ant-design/icons";
import type { MenuProps } from "antd";

import type { AccessLevel } from "@/features/auth/types";

import type { AppRole } from "./app-role";

/**
 * Per-role main navigation. Extend each role with more items when needed.
 * Profile is available for every persona (division / area / homucho).
 */
export function getNavItemsForRole(
  role: AppRole,
  accessLevel?: AccessLevel,
): MenuProps["items"] {
  void role;
  const items: MenuProps["items"] = [
    {
      key: "/dashboard",
      icon: <DashboardOutlined />,
      label: "ダッシュボード",
    },
  ];
  if (accessLevel === 0) {
    items.push({
      key: "/hl-surveys",
      icon: <FileTextOutlined />,
      label: "調査データ",
    });
    items.push({
      key: "/facilities/roster",
      icon: <BuildOutlined />,
      label: "拠点・エリア一覧",
    });
    items.push({
      key: "/settings/survey-indicators",
      icon: <SettingOutlined />,
      label: "調査指標の閾値",
    });
  }
  if (accessLevel === 2 || accessLevel === 3) {
    items.push({
      key: "/settings/survey-indicators",
      icon: <SettingOutlined />,
      label: "調査指標の閾値",
    });
  }
  items.push({
    key: "/profile",
    icon: <UserOutlined />,
    label: "プロフィール",
  });
  return items;
}

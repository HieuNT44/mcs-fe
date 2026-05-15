"use client";

import {
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from "@ant-design/icons";
import { Button, Divider, Layout, Menu, Tooltip, theme, Typography } from "antd";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { getNavItemsForRole, resolveAppRole } from "@/core/navigation";
import { UserButton } from "@/features/auth/components/UserButton";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { HeaderNotifications } from "./header-notifications";
import { headerPageTitleJa } from "../utils/header-page-title";
import type { User } from "@/features/auth/types";

import styles from "./authenticated-app-shell.module.scss";

const { Header, Sider, Content } = Layout;

type AuthenticatedAppShellProps = {
  user: User;
  children: React.ReactNode;
};

const SIDER_EXPANDED_WIDTH = 255;
const SIDER_COLLAPSED_WIDTH = 80;

export function AuthenticatedAppShell({
  user,
  children,
}: AuthenticatedAppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { token } = theme.useToken();
  const [collapsed, setCollapsed] = useState(false);
  const { logout, isPending } = useAuth();

  const appRole = useMemo(() => resolveAppRole(user.accessLevel), [user.accessLevel]);
  const menuItems = useMemo(
    () => getNavItemsForRole(appRole, user.accessLevel),
    [appRole, user.accessLevel],
  );

  const siderWidth = collapsed ? SIDER_COLLAPSED_WIDTH : SIDER_EXPANDED_WIDTH;

  const pageTitle = headerPageTitleJa(pathname);

  const siderSelectedKey = useMemo(() => {
    if (pathname === "/profile" || pathname.startsWith("/profile/")) {
      return "/profile";
    }
    if (pathname === "/facilities/roster" || pathname.startsWith("/facilities/roster/")) {
      return "/facilities/roster";
    }
    if (pathname === "/hl-surveys" || pathname.startsWith("/hl-surveys/")) {
      return "/hl-surveys";
    }
    if (pathname === "/settings/survey-indicators" || pathname.startsWith("/settings/survey-indicators/")) {
      return "/settings/survey-indicators";
    }
    return pathname;
  }, [pathname]);

  return (
    <Layout hasSider className={styles.AuthenticatedAppShell}>
      <Sider
        className={styles.AuthenticatedAppShell__sider}
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        width={SIDER_EXPANDED_WIDTH}
        collapsedWidth={SIDER_COLLAPSED_WIDTH}
        theme="light"
        style={{
          height: "100vh",
          position: "fixed",
          insetInlineStart: 0,
          top: 0,
          bottom: 0,
        }}
      >
        <div className={styles.AuthenticatedAppShell__siderBody}>
          <Link href="/dashboard" className={styles.AuthenticatedAppShell__logoLink}>
            <Image
              src="/logo_header.svg"
              alt="MCS"
              width={102}
              height={38}
              priority
              className={
                collapsed
                  ? `${styles.AuthenticatedAppShell__logo} ${styles.AuthenticatedAppShell__logo_collapsed}`
                  : styles.AuthenticatedAppShell__logo
              }
            />
          </Link>
          <div className={styles.AuthenticatedAppShell__menuWrapper}>
            <Menu
              mode="inline"
              selectedKeys={[siderSelectedKey]}
              items={menuItems}
              onClick={({ key }) => {
                router.push(String(key));
              }}
              className={styles.AuthenticatedAppShell__menu}
              style={{ borderInlineEnd: "none" }}
            />
          </div>
          <div className={styles.AuthenticatedAppShell__siderFooter}>
            <Tooltip title={collapsed ? "ログアウト" : ""} placement="right">
              <Button
                type="text"
                danger
                block={!collapsed}
                loading={isPending}
                icon={<LogoutOutlined />}
                onClick={() => {
                  void logout();
                }}
                className={
                  collapsed
                    ? `${styles.AuthenticatedAppShell__logoutBtn} ${styles.AuthenticatedAppShell__logoutBtn_collapsed}`
                    : styles.AuthenticatedAppShell__logoutBtn
                }
              >
                {!collapsed ? "ログアウト" : null}
              </Button>
            </Tooltip>
          </div>
        </div>
      </Sider>
      <Layout
        className={styles.AuthenticatedAppShell__inner}
        style={{ marginInlineStart: siderWidth }}
      >
        <Header
          className={styles.AuthenticatedAppShell__header}
          style={{
            width: `calc(100% - ${siderWidth}px)`,
            background: token.colorBgContainer,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <div className={styles.AuthenticatedAppShell__headerLeft}>
            <Button
              type="text"
              aria-label={collapsed ? "サイドバーを開く" : "サイドバーを閉じる"}
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed((value) => !value)}
              style={{ fontSize: 18, width: 44, height: 44 }}
            />
            <Divider
              orientation="vertical"
              className={styles.AuthenticatedAppShell__headerDivider}
            />
            <Typography.Text
              strong
              className={styles.AuthenticatedAppShell__headerTitle}
            >
              {pageTitle}
            </Typography.Text>
          </div>
          <div className={styles.AuthenticatedAppShell__headerSpacer} />
          <div className={styles.AuthenticatedAppShell__headerRight}>
            <HeaderNotifications />
            <Divider
              orientation="vertical"
              className={styles.AuthenticatedAppShell__headerDivider}
            />
            <UserButton />
          </div>
        </Header>
        <Content
          className={styles.AuthenticatedAppShell__content}
          style={{ background: token.colorBgLayout }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}

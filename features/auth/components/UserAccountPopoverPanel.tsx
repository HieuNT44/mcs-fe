"use client";

import {
  CheckOutlined,
  EnvironmentOutlined,
  LogoutOutlined,
  SettingOutlined,
  UserOutlined,
  IdcardOutlined,
} from "@ant-design/icons";
import { Button, Divider, Flex, Typography } from "antd";
import { usePathname, useRouter } from "next/navigation";

import { defaultAvatarSrcForAppRole, resolveAppRole } from "@/core/navigation";

import type { User } from "../types";
import { accessLevelLabelJa, userScopeSummaryJa } from "../lib/access-control";
import { useAuth } from "../hooks/use-auth";

import { RoleAvatarDisplay } from "./role-avatar-display";
import styles from "./user-account-popover-panel.module.scss";

const { Text } = Typography;

type UserAccountPopoverPanelProps = {
  user: User;
  onRequestClose: () => void;
};

/** Same diameter as header avatar. */
const PANEL_AVATAR_PX = 32;

/** Vertical gap between role and email lines (popover profile row). */
const PROFILE_EMAIL_ROLE_GAP_PX = 5;

/** Horizontal gap between icon and text (info + shortcut rows). */
const ICON_TEXT_GAP_PX = 10;

/** Vertical gap between stacked rows. */
const ROW_STACK_GAP_PX = 8;

export function UserAccountPopoverPanel({
  user,
  onRequestClose,
}: UserAccountPopoverPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout, isPending } = useAuth();

  const avatarSrc = defaultAvatarSrcForAppRole(resolveAppRole(user.accessLevel));
  const scopeLine = userScopeSummaryJa(user);

  const handleLogout = async () => {
    onRequestClose();
    await logout();
  };

  const goShortcut = (path: string) => {
    onRequestClose();
    router.push(path);
  };

  const dividerStyle = { margin: "12px 0", borderColor: "#D6D3D0" };

  return (
    <div className={styles["user-account-popover-panel"]}>
      <Flex
        align="center"
        gap={12}
        className={styles["user-account-popover-panel__profileRow"]}
      >
        <RoleAvatarDisplay
          src={avatarSrc}
          alt={user.fullName}
          displaySizePx={PANEL_AVATAR_PX}
        />
        <Flex
          vertical
          gap={PROFILE_EMAIL_ROLE_GAP_PX}
          className={styles["user-account-popover-panel__profileText"]}
        >
          <Text
            ellipsis={{ tooltip: accessLevelLabelJa(user.accessLevel) }}
            className={styles["user-account-popover-panel__profileRole"]}
          >
            {accessLevelLabelJa(user.accessLevel)}
          </Text>
          <Text
            ellipsis={{ tooltip: user.email }}
            className={styles["user-account-popover-panel__profileEmail"]}
          >
            {user.email}
          </Text>
        </Flex>
      </Flex>

      <Divider style={dividerStyle} />

      <Flex
        vertical
        gap={ROW_STACK_GAP_PX}
        className={styles["user-account-popover-panel__infoBlock"]}
      >
        <Flex
          align="center"
          gap={ICON_TEXT_GAP_PX}
          className={styles["user-account-popover-panel__infoRow"]}
        >
          <UserOutlined
            className={styles["user-account-popover-panel__infoIcon"]}
            aria-hidden
          />
          <Text
            className={styles["user-account-popover-panel__infoText"]}
            ellipsis={{ tooltip: user.fullName }}
          >
            {user.fullName}
          </Text>
        </Flex>
        <Flex
          align="center"
          gap={ICON_TEXT_GAP_PX}
          className={styles["user-account-popover-panel__infoRow"]}
        >
          <IdcardOutlined
            className={styles["user-account-popover-panel__infoIcon"]}
            aria-hidden
          />
          <Text
            className={styles["user-account-popover-panel__infoText"]}
            ellipsis={{
              tooltip: accessLevelLabelJa(user.accessLevel),
            }}
          >
            {accessLevelLabelJa(user.accessLevel)}
          </Text>
        </Flex>
        <Flex
          align="center"
          gap={ICON_TEXT_GAP_PX}
          className={styles["user-account-popover-panel__infoRow"]}
        >
          <EnvironmentOutlined
            className={styles["user-account-popover-panel__infoIcon"]}
            aria-hidden
          />
          <Text
            className={styles["user-account-popover-panel__infoText"]}
            ellipsis={{ tooltip: scopeLine }}
          >
            {scopeLine}
          </Text>
        </Flex>
      </Flex>

      <Divider style={dividerStyle} />

      <div className={styles["user-account-popover-panel__infoBlock"]}>
        <div className={styles["user-account-popover-panel__sectionLabel"]}>
          ショートカット
        </div>
        <Flex vertical gap={0} className={styles["user-account-popover-panel__shortcutList"]}>
          <Button
            type="text"
            block
            icon={<SettingOutlined aria-hidden />}
            className={`${styles["user-account-popover-panel__menuBtn"]} ${styles["user-account-popover-panel__menuBtn--shortcut"]}`}
            onClick={() => goShortcut("/settings")}
          >
            <span className={styles["user-account-popover-panel__menuBtnMain"]}>
              <span className={styles["user-account-popover-panel__menuBtnLabel"]}>設定</span>
              {pathname === "/settings" || pathname.startsWith("/settings/") ? (
                <CheckOutlined
                  className={styles["user-account-popover-panel__menuBtnCheck"]}
                  aria-hidden
                />
              ) : null}
            </span>
          </Button>
          <Button
            type="text"
            block
            icon={<UserOutlined aria-hidden />}
            className={`${styles["user-account-popover-panel__menuBtn"]} ${styles["user-account-popover-panel__menuBtn--shortcut"]}`}
            onClick={() => goShortcut("/profile")}
          >
            <span className={styles["user-account-popover-panel__menuBtnMain"]}>
              <span className={styles["user-account-popover-panel__menuBtnLabel"]}>
                プロフィール
              </span>
              {pathname === "/profile" || pathname.startsWith("/profile/") ? (
                <CheckOutlined
                  className={styles["user-account-popover-panel__menuBtnCheck"]}
                  aria-hidden
                />
              ) : null}
            </span>
          </Button>
        </Flex>
      </div>

      <Divider style={dividerStyle} />

      <Button
        type="text"
        danger
        block
        loading={isPending}
        className={`${styles["user-account-popover-panel__menuBtn"]} ${styles["user-account-popover-panel__menuBtn--logout"]}`}
        icon={<LogoutOutlined aria-hidden />}
        onClick={() => {
          void handleLogout();
        }}
      >
        <span className={styles["user-account-popover-panel__menuBtnLabel"]}>
          ログアウト
        </span>
      </Button>
    </div>
  );
}

"use client";

import { Button, Popover, Skeleton } from "antd";
import { useState } from "react";

import { defaultAvatarSrcForAppRole, resolveAppRole } from "@/core/navigation";
import { useCurrentUser } from "../hooks/use-current-user";

import { RoleAvatarDisplay } from "./role-avatar-display";
import { UserAccountPopoverPanel } from "./UserAccountPopoverPanel";

/** Outer tap target fits ring (32px + 8px padding + 8px border); avoids flex shrink blur in the header. */
const TRIGGER_MIN_PX = 48;

export function UserButton() {
  const { user, isHydrated } = useCurrentUser();
  const [open, setOpen] = useState(false);

  if (!isHydrated) {
    return (
      <div className="UserButton" style={{ flexShrink: 0 }}>
        <Skeleton.Avatar active size={32} />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const avatarSrc = defaultAvatarSrcForAppRole(resolveAppRole(user.accessLevel));

  return (
    <div className="UserButton" style={{ flexShrink: 0 }}>
      <Popover
        arrow={false}
        placement="bottomRight"
        trigger={["click"]}
        destroyOnHidden
        open={open}
        onOpenChange={setOpen}
        styles={{
          container: {
            padding: 0,
          },
          root: {
            maxWidth: "min(360px, calc(100vw - 24px))",
          },
        }}
        content={
          <UserAccountPopoverPanel user={user} onRequestClose={() => setOpen(false)} />
        }
      >
        <Button
          type="text"
          aria-label="アカウントメニュー"
          aria-expanded={open}
          style={{
            minWidth: TRIGGER_MIN_PX,
            minHeight: TRIGGER_MIN_PX,
            width: TRIGGER_MIN_PX,
            height: TRIGGER_MIN_PX,
            padding: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <RoleAvatarDisplay src={avatarSrc} alt={user.fullName} />
        </Button>
      </Popover>
    </div>
  );
}

"use client";

import { BellOutlined } from "@ant-design/icons";
import { App, Badge, Button, Tooltip } from "antd";

/** Replace with unread count from API when available. */
const MOCK_UNREAD_NOTIFICATION_COUNT = 8;

export function HeaderNotifications() {
  const { message } = App.useApp();

  return (
    <div className="HeaderNotifications">
      <Tooltip title="お知らせ">
        <Badge
          count={MOCK_UNREAD_NOTIFICATION_COUNT}
          size="small"
          offset={[-10, 10]}
        >
          <Button
            type="text"
            icon={<BellOutlined style={{ fontSize: 18 }} />}
            aria-label="お知らせ"
            onClick={() => {
              void message.info({
                content: "お知らせ機能は準備中です。",
                duration: 2,
              });
            }}
            style={{ width: 44, height: 44 }}
          />
        </Badge>
      </Tooltip>
    </div>
  );
}

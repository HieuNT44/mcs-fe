"use client";

import { Typography } from "antd";
import {
  DEMO_AUTH_PASSWORD,
  LOGIN_PAGE_DEMO_ACCOUNTS,
} from "../demo-accounts";

const { Text } = Typography;

const labelBlueStyle = { color: "var(--color-link)" } as const;

/**
 * Small note under the login card for customer demos.
 */
export function LoginDemoAccountsNote() {
  return (
    <div className="LoginDemoAccountsNote w-full max-w-[440px] px-1">
      <Text
        type="secondary"
        style={{ fontSize: 10, lineHeight: 1.5, display: "block" }}
      >
        デモ用アカウント
        <br />
        <br />
        {LOGIN_PAGE_DEMO_ACCOUNTS.map((a) => (
          <span key={a.email}>
            {a.labelJa}：
            <br />
            + <span style={labelBlueStyle}>メールアドレス</span>
            {": "}
            {a.email}
            <br />
            + <span style={labelBlueStyle}>パスワード</span>
            {": "}
            {DEMO_AUTH_PASSWORD}
            <br />
            <br />
          </span>
        ))}
      </Text>
    </div>
  );
}

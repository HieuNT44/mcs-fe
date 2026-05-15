import Link from "next/link";
import { redirect } from "next/navigation";

import { Card } from "antd";
import Paragraph from "antd/es/typography/Paragraph";
import Title from "antd/es/typography/Title";

import { getCurrentUser } from "@/features/auth/server";
import { AppPageBreadcrumb } from "@/features/shell";

export const metadata = {
  title: "設定",
};

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <AppPageBreadcrumb currentPageLabel="設定" />
      <Card>
        <Title level={3} style={{ marginTop: 0 }}>
          設定
        </Title>
        <Paragraph>設定画面は準備中です。</Paragraph>
        {user.accessLevel === 0 ? (
          <Paragraph style={{ marginBottom: 0 }}>
            <Link href="/settings/survey-indicators">評価指標の設定（全社）</Link>
          </Paragraph>
        ) : null}
        {user.accessLevel === 2 ? (
          <Paragraph style={{ marginBottom: 0 }}>
            <Link href="/settings/survey-indicators">調査指標の閾値</Link>
          </Paragraph>
        ) : null}
        {user.accessLevel === 3 ? (
          <Paragraph style={{ marginBottom: 0 }}>
            <Link href="/settings/survey-indicators">調査指標の閾値（閲覧）</Link>
          </Paragraph>
        ) : null}
      </Card>
    </>
  );
}

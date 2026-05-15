"use client";

import { Card, Space, Typography } from "antd";
import type { ReactNode } from "react";

const { Title, Text } = Typography;

type AuthCardProps = {
  title: string;
  description?: string;
  footer?: ReactNode;
  /** Rendered below the card (e.g. demo account hint). */
  postCard?: ReactNode;
  children: ReactNode;
};

export function AuthCard({
  title,
  description,
  footer,
  postCard,
  children,
}: AuthCardProps) {
  return (
    <div className="AuthCard flex w-full flex-col items-stretch gap-3">
      <Card
        variant="outlined"
        className="w-full max-w-[440px] shadow-sm"
        styles={{ body: { padding: 32 } }}
      >
        <Space orientation="vertical" size={24} className="w-full">
          <Space orientation="vertical" size={4} className="w-full">
            <Title level={3} style={{ margin: 0 }}>
              {title}
            </Title>
            {description ? (
              <Text type="secondary">{description}</Text>
            ) : null}
          </Space>
          {children}
          {footer ? <div className="text-center">{footer}</div> : null}
        </Space>
      </Card>
      {postCard ? <div className="w-full">{postCard}</div> : null}
    </div>
  );
}

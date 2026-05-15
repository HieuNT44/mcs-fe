"use client";

import {
  ClockCircleOutlined,
  EditOutlined,
  EnvironmentOutlined,
  IdcardOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Card } from "antd";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";

import { defaultAvatarSrcForAppRole, resolveAppRole } from "@/core/navigation";
import type { User } from "@/features/auth/types";

function displayOrDash(value: string | null | undefined): string {
  const t = (value ?? "").trim();
  return t === "" ? "—" : t;
}

function formatProfileLastUpdated(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

const cardSurfaceClass =
  "border border-solid border-[var(--color-border-default)] rounded-lg bg-[var(--color-surface)] shadow-[var(--shadow-level-1)] [&_.ant-card-body]:p-6";

/** Left profile summary card (reference: softer corners, roomier top padding). */
const profileSummaryCardClass =
  "border border-solid border-[var(--color-border-default)] rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-level-1)] [&_.ant-card-body]:px-6 [&_.ant-card-body]:pb-6 [&_.ant-card-body]:pt-7";

/** Fixed width rail; inner cell stretches to match the label+value column height. */
const profileInfoRowIconRailClass =
  "flex w-[var(--size-profile-overview-icon-tile)] shrink-0 flex-col min-h-0 self-stretch";

const profileInfoRowIconCellClass =
  "flex min-h-0 flex-1 items-center justify-center rounded-md bg-[var(--color-stone-02)] text-[var(--text-profile-overview-icon)] leading-none text-[var(--color-stone-04)]";

type ProfileInfoRowProps = {
  icon: ReactNode;
  label: string;
  value: string;
  valueMultiline?: boolean;
};

type ProfileSidebarMetaRowProps = {
  icon: ReactNode;
  title: string;
  value: string;
};

function ProfileSidebarMetaRow({ icon, title, value }: ProfileSidebarMetaRowProps) {
  return (
    <div className="ProfileSidebarMetaRow flex flex-row items-start gap-3">
      <span
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center text-[18px] leading-none text-[var(--color-stone-04)]"
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0 text-left">
        <div className="text-[var(--text-xs)] font-normal leading-[var(--leading-normal)] text-[var(--color-text-grey)]">
          {title}
        </div>
        <div className="mt-1 text-[var(--text-base)] font-normal leading-[var(--leading-normal)] text-[var(--color-text-black)]">
          {value}
        </div>
      </div>
    </div>
  );
}

/** Native div + Tailwind only. Icon rail stretches to the same height as the text column. */
function ProfileInfoRow({
  icon,
  label,
  value,
  valueMultiline,
}: ProfileInfoRowProps) {
  return (
    <div className="flex flex-row items-stretch gap-6 border-b border-solid border-[var(--color-border-default)] py-4 last:border-b-0">
      <div className={profileInfoRowIconRailClass} aria-hidden>
        <div className={profileInfoRowIconCellClass}>{icon}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[var(--text-profile-overview-label)] font-normal leading-[var(--leading-normal)] text-[var(--color-text-grey)]">
          {label}
        </div>
        <div
          className={`break-words text-[var(--text-profile-overview-value)] font-bold leading-[var(--leading-normal)] text-[var(--color-text-grey)] ${valueMultiline ? "whitespace-pre-wrap" : ""}`}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

export type ProfileOverviewViewProps = {
  user: User;
};

export function ProfileOverviewView({ user }: ProfileOverviewViewProps) {
  const role = resolveAppRole(user.accessLevel);
  const fallbackAvatar = defaultAvatarSrcForAppRole(role);
  const avatarSrc = useMemo(() => {
    const fromUser = (user.avatarUrl ?? "").trim();
    return fromUser !== "" ? fromUser : fallbackAvatar;
  }, [user.avatarUrl, fallbackAvatar]);

  const infoRows = [
    {
      key: "mail",
      icon: <UserOutlined />,
      label: "アカウント",
      value: user.email,
      multiline: false as const,
    },
    {
      key: "name",
      icon: <UserOutlined />,
      label: "氏名",
      value: user.fullName,
      multiline: false as const,
    },
    {
      key: "contact",
      icon: <MailOutlined />,
      label: "連絡先メールアドレス",
      value: displayOrDash(user.contactEmail),
      multiline: false as const,
    },
    {
      key: "phone",
      icon: <PhoneOutlined />,
      label: "電話番号",
      value: displayOrDash(user.phone),
      multiline: false as const,
    },
    {
      key: "address",
      icon: <EnvironmentOutlined />,
      label: "住所",
      value: displayOrDash(user.address),
      multiline: true as const,
    },
  ];

  return (
    <div className="ProfileOverviewView w-full max-w-full">
      <div className="mb-6 flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <h1 className="text-[28px] font-black leading-tight text-[#23221E]">
          プロフィール
        </h1>
        <div className="flex w-full shrink-0 flex-wrap gap-2 sm:w-auto sm:justify-end">
          <Link href="/profile/settings" className="inline-flex no-underline">
            <Button type="default" icon={<EditOutlined aria-hidden />}>
              編集
            </Button>
          </Link>
          <Link href="/profile/settings?tab=security" className="inline-flex no-underline">
            <Button type="primary" icon={<LockOutlined aria-hidden />}>
              パスワード変更
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex w-full max-w-full flex-col gap-6 md:flex-row md:items-start">
        <Card
          variant="borderless"
          className={`${profileSummaryCardClass} w-full shrink-0 md:w-[320px] md:max-w-[320px]`}
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="box-border flex size-[144px] shrink-0 items-center justify-center rounded-full border-2 border-solid border-[var(--color-text-black)] bg-[var(--color-surface)] p-1">
              <Avatar
                size={128}
                src={avatarSrc}
                icon={<UserOutlined />}
                className="shrink-0 [&_img]:object-contain"
              />
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <p className="m-0 text-[var(--text-base)] font-bold leading-[var(--leading-tight)] text-[var(--color-text-black)]">
                {user.fullName}
              </p>
              <p className="m-0 text-[var(--text-sm)] font-normal leading-[var(--leading-tight)] text-[var(--color-text-grey)]">
                {user.email}
              </p>
            </div>
          </div>
          <div className="ProfileSidebarMeta mt-6 w-full border-0 border-t border-solid border-[var(--color-border-default)] pt-6">
            <div className="flex w-full flex-col gap-4 pl-1">
              <ProfileSidebarMetaRow
                icon={<IdcardOutlined />}
                title="役職"
                value={displayOrDash(user.jobTitle)}
              />
              <ProfileSidebarMetaRow
                icon={<ClockCircleOutlined />}
                title="最終更新"
                value={formatProfileLastUpdated(user.updatedAt)}
              />
            </div>
          </div>
        </Card>

        <Card variant="borderless" className={`${cardSurfaceClass} min-w-0 w-full flex-1`}>
          <h2 className="mb-1 text-[var(--text-lg)] font-[var(--font-weight-profile-section)] leading-[var(--leading-normal)] text-[var(--color-text-black)]">
            アカウント情報
          </h2>
          <p className="mb-5 text-[var(--text-base)] font-normal leading-normal text-[var(--color-text-grey)]">
            個人情報とアカウントの詳細です。
          </p>

          <div className="flex flex-col gap-0">
            {infoRows.map((row) => (
              <ProfileInfoRow
                key={row.key}
                icon={row.icon}
                label={row.label}
                value={row.value}
                valueMultiline={row.multiline}
              />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

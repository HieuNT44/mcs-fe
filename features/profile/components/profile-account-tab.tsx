"use client";

import { QuestionCircleOutlined, UploadOutlined, UserOutlined } from "@ant-design/icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, App, Avatar, Button, Flex, Form, Input, Space, Tooltip, Upload } from "antd";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";

import { defaultAvatarSrcForAppRole, resolveAppRole } from "@/core/navigation";
import { useAuthStore } from "@/features/auth/stores/auth-store";
import type { User } from "@/features/auth/types";
import { updateProfileAction } from "@/features/profile/actions";
import {
  profileEditSchema,
  type ProfileEditFormData,
} from "@/features/profile/validations";

function buildProfileDefaults(u: User): ProfileEditFormData {
  return {
    fullName: u.fullName,
    jobTitle: u.jobTitle ?? "",
    phone: u.phone ?? "",
    contactEmail: u.contactEmail ?? "",
    address: u.address ?? "",
  };
}

export type ProfileAccountTabProps = {
  user: User;
};

export function ProfileAccountTab({ user }: ProfileAccountTabProps) {
  const router = useRouter();
  const { message } = App.useApp();
  const [bannerError, setBannerError] = useState<string | null>(null);

  const defaults = useMemo(() => buildProfileDefaults(user), [user]);

  const userSyncKey = useMemo(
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
    [
      user.id,
      user.fullName,
      user.jobTitle,
      user.phone,
      user.contactEmail,
      user.address,
      user.updatedAt,
    ],
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ProfileEditFormData>({
    resolver: zodResolver(profileEditSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    reset(buildProfileDefaults(user));
  }, [userSyncKey, reset, user]);

  const roleFallbackSrc = defaultAvatarSrcForAppRole(resolveAppRole(user.accessLevel));
  const avatarDisplaySrc = useMemo(() => {
    const fromUser = (user.avatarUrl ?? "").trim();
    if (fromUser !== "") {
      return fromUser;
    }
    return roleFallbackSrc;
  }, [user.avatarUrl, roleFallbackSrc]);

  const onSubmit = handleSubmit(async (values) => {
    setBannerError(null);
    const result = await updateProfileAction(values);
    if (!result.ok) {
      setBannerError(result.message);
      if (result.fieldErrors) {
        for (const [name, messages] of Object.entries(result.fieldErrors)) {
          const first = messages?.[0];
          if (first) {
            setError(name as keyof ProfileEditFormData, {
              type: "server",
              message: first,
            });
          }
        }
      }
      return;
    }
    useAuthStore.getState().setUser(result.data.user);
    reset(buildProfileDefaults(result.data.user));
    message.success("プロフィールを保存しました。");
    router.refresh();
  });

  const busy = isSubmitting;

  const handleCancel = () => {
    setBannerError(null);
    reset(buildProfileDefaults(user));
    router.push("/profile");
  };

  return (
    <div className="ProfileAccountTab">
      <div className="flex flex-col gap-3 pt-[var(--spacing-m)]">
        <Flex align="flex-start" gap={16} className="pb-3">
          <Avatar size={96} src={avatarDisplaySrc} icon={<UserOutlined />} />
          <Space orientation="vertical" size={8}>
            <Tooltip title="現在、プロフィール画像の保存は利用できません。">
              <span className="inline-flex">
                <Upload accept="image/jpeg,image/png,image/webp" maxCount={1} showUploadList={false} disabled>
                  <Button icon={<UploadOutlined />} disabled>
                    アバターをアップロード
                  </Button>
                </Upload>
              </span>
            </Tooltip>
            <p className="text-[var(--text-xs)] leading-[var(--leading-normal)] text-[var(--color-text-grey)]">
              画像のアップロード・URL指定は一時的に無効です。
            </p>
          </Space>
        </Flex>

        <Form layout="vertical" onFinish={onSubmit} disabled={busy}>
          <Space orientation="vertical" size={12} className="w-full">
            {bannerError ? (
              <Alert type="error" message={bannerError} showIcon closable />
            ) : null}

            <Controller
              control={control}
              name="fullName"
              render={({ field }) => (
                <Form.Item
                  label="氏名"
                  required
                  validateStatus={errors.fullName ? "error" : ""}
                  help={errors.fullName?.message}
                >
                  <Input {...field} autoComplete="name" />
                </Form.Item>
              )}
            />

            <Controller
              control={control}
              name="jobTitle"
              render={({ field }) => (
                <Form.Item
                  label="役職"
                  validateStatus={errors.jobTitle ? "error" : ""}
                  help={errors.jobTitle?.message}
                >
                  <Input {...field} autoComplete="organization-title" placeholder="任意" />
                </Form.Item>
              )}
            />

            <Form.Item
              label={
                <span>
                  ログインメールアドレス{" "}
                  <Tooltip title="ログインIDとして使用されるため変更できません。">
                    <QuestionCircleOutlined aria-label="ヘルプ" />
                  </Tooltip>
                </span>
              }
            >
              <Input value={user.email} disabled />
            </Form.Item>

            <Controller
              control={control}
              name="contactEmail"
              render={({ field }) => (
                <Form.Item
                  label="連絡先メールアドレス"
                  validateStatus={errors.contactEmail ? "error" : ""}
                  help={errors.contactEmail?.message}
                >
                  <Input
                    {...field}
                    type="email"
                    autoComplete="email"
                    placeholder="任意（社内連絡用）"
                  />
                </Form.Item>
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <Form.Item
                  label="電話番号"
                  validateStatus={errors.phone ? "error" : ""}
                  help={errors.phone?.message}
                >
                  <Input {...field} autoComplete="tel" placeholder="例: 090-1234-5678" />
                </Form.Item>
              )}
            />

            <Controller
              control={control}
              name="address"
              render={({ field }) => (
                <Form.Item
                  label="住所"
                  validateStatus={errors.address ? "error" : ""}
                  help={errors.address?.message}
                >
                  <Input.TextArea
                    {...field}
                    autoComplete="street-address"
                    placeholder="任意"
                    rows={3}
                    className="leading-[var(--leading-normal)]"
                  />
                </Form.Item>
              )}
            />

            <Flex justify="flex-end" gap={8} className="mt-[var(--spacing-s)]" wrap="wrap">
              <Button type="primary" danger htmlType="button" onClick={handleCancel} disabled={busy}>
                キャンセル
              </Button>
              <Button type="primary" htmlType="submit" loading={busy}>
                保存
              </Button>
            </Flex>
          </Space>
        </Form>
      </div>
    </div>
  );
}

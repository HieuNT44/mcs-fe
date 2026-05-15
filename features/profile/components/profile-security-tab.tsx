"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { Alert, App, Button, Flex, Form, Input, Space } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { getFirebaseAuth } from "@/core/lib/firebase-client";
import {
  firebaseErrorToJaMessage,
  getFirebaseAuthErrorCode,
} from "@/features/auth/lib/firebase-error-map";
import {
  changePasswordSchema,
  type ChangePasswordFormData,
} from "@/features/profile/validations";

const emptyPasswordForm: ChangePasswordFormData = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export function ProfileSecurityTab() {
  const router = useRouter();
  const { message } = App.useApp();
  const [bannerError, setBannerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: emptyPasswordForm,
  });

  const onSubmit = handleSubmit(async (values) => {
    setBannerError(null);
    const auth = getFirebaseAuth();
    const credUser = auth.currentUser;
    if (!credUser?.email) {
      setBannerError(
        "クライアントの認証状態を確認できませんでした。一度ログアウトしてから再度ログインしてください。",
      );
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(
        credUser.email,
        values.currentPassword,
      );
      await reauthenticateWithCredential(credUser, credential);
      await updatePassword(credUser, values.newPassword);
      reset(emptyPasswordForm);
      message.success("パスワードを更新しました。");
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      setBannerError(firebaseErrorToJaMessage(code ?? ""));
    }
  });

  const busy = isSubmitting;

  const handleCancel = () => {
    setBannerError(null);
    reset(emptyPasswordForm);
    router.push("/profile");
  };

  return (
    <div className="ProfileSecurityTab">
      <div className="pt-[var(--spacing-m)]">
        <p className="mb-[var(--spacing-s)] text-[var(--text-sm)] leading-[var(--leading-normal)] text-[var(--color-text-grey)]">
          現在のパスワードを確認したうえで、新しいパスワードに更新します。
        </p>

        <Form layout="vertical" onFinish={onSubmit} disabled={busy}>
          <Space orientation="vertical" size={0} className="w-full">
            {bannerError ? (
              <Alert type="error" message={bannerError} showIcon closable />
            ) : null}

            <Controller
              control={control}
              name="currentPassword"
              render={({ field }) => (
                <Form.Item
                  label="現在のパスワード"
                  required
                  validateStatus={errors.currentPassword ? "error" : ""}
                  help={errors.currentPassword?.message}
                >
                  <Input.Password
                    {...field}
                    autoComplete="current-password"
                    placeholder="現在のパスワード"
                  />
                </Form.Item>
              )}
            />

            <Controller
              control={control}
              name="newPassword"
              render={({ field }) => (
                <Form.Item
                  label="新しいパスワード"
                  required
                  validateStatus={errors.newPassword ? "error" : ""}
                  help={errors.newPassword?.message}
                >
                  <Input.Password
                    {...field}
                    autoComplete="new-password"
                    placeholder="8文字以上・英字と数字を含む"
                  />
                </Form.Item>
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field }) => (
                <Form.Item
                  label="新しいパスワード（確認）"
                  required
                  validateStatus={errors.confirmPassword ? "error" : ""}
                  help={errors.confirmPassword?.message}
                >
                  <Input.Password
                    {...field}
                    autoComplete="new-password"
                    placeholder="もう一度入力"
                  />
                </Form.Item>
              )}
            />

            <Flex justify="flex-end" gap={8} className="mt-[var(--spacing-s)]" wrap="wrap">
              <Button type="primary" danger htmlType="button" onClick={handleCancel} disabled={busy}>
                キャンセル
              </Button>
              <Button type="primary" htmlType="submit" loading={busy}>
                パスワードを更新
              </Button>
            </Flex>
          </Space>
        </Form>
      </div>
    </div>
  );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Form, Input, Space } from "antd";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { useAuth } from "../hooks/use-auth";
import {
  registerSchema,
  type RegisterFormData,
} from "../validations/register.schema";

type RegisterFormProps = {
  redirectTo?: string;
};

export function RegisterForm({ redirectTo }: RegisterFormProps) {
  const { register, isPending } = useAuth({ redirectTo });
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await register(values);
    if (!result.ok) {
      setFormError(result.message);
      if (result.fieldErrors) {
        for (const [name, messages] of Object.entries(result.fieldErrors)) {
          const first = messages?.[0];
          if (first) {
            setError(name as keyof RegisterFormData, {
              type: "server",
              message: first,
            });
          }
        }
      }
    }
  });

  const busy = isSubmitting || isPending;

  return (
    <div className="RegisterForm">
      <Form layout="vertical" onFinish={onSubmit} disabled={busy}>
        <Space orientation="vertical" size={16} className="w-full">
          {formError ? (
            <Alert type="error" message={formError} showIcon closable />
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
                <Input
                  {...field}
                  size="large"
                  autoComplete="name"
                  placeholder="山田 太郎"
                />
              </Form.Item>
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Form.Item
                label="メールアドレス"
                required
                validateStatus={errors.email ? "error" : ""}
                help={errors.email?.message}
              >
                <Input
                  {...field}
                  type="email"
                  size="large"
                  autoComplete="email"
                  placeholder="name@example.com"
                />
              </Form.Item>
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <Form.Item
                label="パスワード"
                required
                validateStatus={errors.password ? "error" : ""}
                help={
                  errors.password?.message ??
                  "8文字以上、英字と数字を含めてください。"
                }
              >
                <Input.Password
                  {...field}
                  size="large"
                  autoComplete="new-password"
                  placeholder="新しいパスワード"
                />
              </Form.Item>
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field }) => (
              <Form.Item
                label="パスワード（確認）"
                required
                validateStatus={errors.confirmPassword ? "error" : ""}
                help={errors.confirmPassword?.message}
              >
                <Input.Password
                  {...field}
                  size="large"
                  autoComplete="new-password"
                  placeholder="同じパスワードを再入力"
                />
              </Form.Item>
            )}
          />

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={busy}
          >
            アカウントを作成
          </Button>
        </Space>
      </Form>
    </div>
  );
}

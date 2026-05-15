"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Checkbox, Form, Input, Space } from "antd";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { useAuth } from "../hooks/use-auth";
import {
  loginSchema,
  type LoginFormData,
} from "../validations/login.schema";

type LoginFormProps = {
  redirectTo?: string;
};

export function LoginForm({ redirectTo }: LoginFormProps) {
  const { login, isPending } = useAuth({ redirectTo });
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: false },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await login(values);
    if (!result.ok) {
      setFormError(result.message);
      if (result.fieldErrors) {
        for (const [name, messages] of Object.entries(result.fieldErrors)) {
          const first = messages?.[0];
          if (first) {
            setError(name as keyof LoginFormData, {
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
    <div className="LoginForm">
      <Form layout="vertical" onFinish={onSubmit} disabled={busy}>
        <Space orientation="vertical" size={16} className="w-full">
          {formError ? (
            <Alert type="error" message={formError} showIcon closable />
          ) : null}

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
                help={errors.password?.message}
              >
                <Input.Password
                  {...field}
                  size="large"
                  autoComplete="current-password"
                  placeholder="パスワードを入力"
                />
              </Form.Item>
            )}
          />

          <div className="flex items-center justify-between">
            <Controller
              control={control}
              name="remember"
              render={({ field }) => (
                <Checkbox
                  checked={Boolean(field.value)}
                  onChange={(event) => field.onChange(event.target.checked)}
                >
                  ログイン状態を保持
                </Checkbox>
              )}
            />
            <Link
              href="/forgot-password"
              className="text-sm text-[var(--color-link)] hover:underline"
            >
              パスワードをお忘れですか？
            </Link>
          </div>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={busy}
          >
            ログイン
          </Button>
        </Space>
      </Form>
    </div>
  );
}

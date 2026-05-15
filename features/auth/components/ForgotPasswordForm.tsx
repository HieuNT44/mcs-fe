"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { sendPasswordResetEmail } from "firebase/auth";
import { Alert, Button, Form, Input, Space } from "antd";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import { getFirebaseAuth } from "@/core/lib/firebase-client";
import {
  firebaseErrorToJaMessage,
  getFirebaseAuthErrorCode,
} from "../lib/firebase-error-map";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormData,
} from "../validations/forgot-password.schema";

export function ForgotPasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    reset,
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSuccess(null);

    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, values.email);
      setSuccess(
        "ご登録のメールアドレス宛にパスワード再設定の手順をお送りしました。",
      );
      reset({ email: "" });
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      setFormError(firebaseErrorToJaMessage(code ?? ""));
      if (code === "auth/invalid-email") {
        setError("email", {
          type: "server",
          message: firebaseErrorToJaMessage(code),
        });
      }
    }
  });

  return (
    <div className="ForgotPasswordForm">
      <Form layout="vertical" onFinish={onSubmit} disabled={isSubmitting}>
        <Space orientation="vertical" size={16} className="w-full">
          {formError ? (
            <Alert type="error" message={formError} showIcon closable />
          ) : null}
          {success ? (
            <Alert type="success" message={success} showIcon />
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

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={isSubmitting}
          >
            再設定メールを送信
          </Button>
        </Space>
      </Form>
    </div>
  );
}

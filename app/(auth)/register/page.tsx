import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard, RegisterForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "新規登録",
};

export default function RegisterPage() {
  return (
    <AuthCard
      title="新規アカウント登録"
      description="必要事項を入力してアカウントを作成してください。"
      footer={
        <span className="text-sm">
          既にアカウントをお持ちの方は{" "}
          <Link
            href="/login"
            className="text-[var(--color-link)] hover:underline"
          >
            ログイン
          </Link>
        </span>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}

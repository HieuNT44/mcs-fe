import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard, LoginDemoAccountsNote, LoginForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "ログイン",
};

export default function LoginPage() {
  return (
    <AuthCard
      title="ログイン"
      description="アカウント情報を入力してログインしてください。"
      postCard={<LoginDemoAccountsNote />}
      footer={
        <span className="text-sm">
          アカウントをお持ちでない方は{" "}
          <Link
            href="/register"
            className="text-[var(--color-link)] hover:underline"
          >
            新規登録
          </Link>
        </span>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}

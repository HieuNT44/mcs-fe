import Link from "next/link";
import type { Metadata } from "next";
import { AuthCard, ForgotPasswordForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "パスワード再設定",
};

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="パスワードの再設定"
      description="ご登録のメールアドレスを入力してください。再設定用のリンクをお送りします。"
      footer={
        <span className="text-sm">
          パスワードを思い出した方は{" "}
          <Link
            href="/login"
            className="text-[var(--color-link)] hover:underline"
          >
            ログインへ戻る
          </Link>
        </span>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}

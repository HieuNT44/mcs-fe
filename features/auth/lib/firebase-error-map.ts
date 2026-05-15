export function firebaseErrorToJaMessage(code: unknown): string {
  const c = typeof code === "string" ? code : "";

  switch (c) {
    case "auth/invalid-email":
      return "メールアドレスの形式が正しくありません。";
    case "auth/user-disabled":
      return "このアカウントは無効化されています。";
    case "auth/user-not-found":
      return "メールアドレスまたはパスワードが正しくありません。";
    case "auth/wrong-password":
      return "メールアドレスまたはパスワードが正しくありません。";
    case "auth/invalid-credential":
      return "メールアドレスまたはパスワードが正しくありません。";
    case "auth/too-many-requests":
      return "試行回数が多すぎます。しばらくしてから再度お試しください。";
    case "auth/email-already-in-use":
    case "auth/email-already-exists":
      return "このメールアドレスは既に登録されています。";
    case "auth/weak-password":
      return "パスワードが弱すぎます。";
    case "auth/requires-recent-login":
      return "セキュリティのため、再度ログインしてからパスワードを変更してください。";
    case "auth/invalid-password":
      return "パスワードが無効です。";
    case "auth/invalid-id-token":
    case "auth/argument-error":
      return "セッションの確立に失敗しました。もう一度お試しください。";
    default:
      return "エラーが発生しました。時間をおいて再度お試しください。";
  }
}

export function getFirebaseAuthErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }
  const maybe = error as { code?: string };
  return typeof maybe.code === "string" ? maybe.code : undefined;
}

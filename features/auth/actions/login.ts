"use server";

import type { ActionResult, AuthSession } from "../types";
import { firebaseIdTokenSchema } from "../validations/firebase-id-token.schema";
import { getFirebaseAdminAuth } from "@/core/lib/firebase-admin";

import {
  firebaseErrorToJaMessage,
  getFirebaseAuthErrorCode,
} from "../lib/firebase-error-map";
import { loadUserProfileForUid } from "../server/load-user-profile";
import { resolveSessionCookieExpiresInMs } from "../server/session-duration";
import { persistSession } from "./_session";

/**
 * Establish a Firebase session cookie from a fresh client ID token.
 */
export async function loginAction(
  input: unknown,
): Promise<ActionResult<AuthSession>> {
  const parsed = firebaseIdTokenSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: "入力内容に誤りがあります。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const expiresInMs = resolveSessionCookieExpiresInMs();
  const auth = getFirebaseAdminAuth();

  try {
    await auth.verifyIdToken(parsed.data.idToken, true);
    const sessionCookie = await auth.createSessionCookie(parsed.data.idToken, {
      expiresIn: expiresInMs,
    });

    const decoded = await auth.verifySessionCookie(sessionCookie, false);
    const user = await loadUserProfileForUid(decoded.uid);

    if (!user) {
      return {
        ok: false,
        message:
          "アカウント権限が未設定です。管理者にユーザー登録・権限設定を依頼してください。",
      };
    }

    const session: AuthSession = {
      user,
      accessToken: sessionCookie,
      expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    };

    await persistSession(session, {
      maxAgeSeconds: Math.floor(expiresInMs / 1000),
    });

    return { ok: true, data: session };
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    return {
      ok: false,
      message: firebaseErrorToJaMessage(code ?? ""),
    };
  }
}

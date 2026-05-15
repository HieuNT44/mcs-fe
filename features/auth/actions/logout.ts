"use server";

import { getFirebaseAdminAuth } from "@/core/lib/firebase-admin";

import { clearSession, readSessionToken } from "./_session";

/**
 * Revoke refresh tokens for the signed-in Firebase user (best-effort)
 * and clear the httpOnly session cookie.
 */
export async function logoutAction(): Promise<{ ok: true }> {
  const token = await readSessionToken();

  if (token) {
    try {
      const auth = getFirebaseAdminAuth();
      const decoded = await auth.verifySessionCookie(token, false);
      await auth.revokeRefreshTokens(decoded.sub);
    } catch {
      // Still clear cookie if verification fails so the shell logs out cleanly.
    }
  }

  await clearSession();
  return { ok: true };
}

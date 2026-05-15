import "server-only";
import { cookies } from "next/headers";
import { env } from "@/core/config/env";
import type { AuthSession } from "../types";

/**
 * Persist the access token in an httpOnly cookie so it is available
 * to both the middleware and any Server Component without leaking
 * the token to JavaScript on the client.
 */
export async function persistSession(
  session: AuthSession,
  options?: { maxAgeSeconds?: number },
): Promise<void> {
  const cookieStore = await cookies();
  const maxAge = options?.maxAgeSeconds ?? env.AUTH_TOKEN_MAX_AGE_SECONDS;
  cookieStore.set(env.AUTH_TOKEN_COOKIE, session.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(env.AUTH_TOKEN_COOKIE);
}

export async function readSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(env.AUTH_TOKEN_COOKIE)?.value ?? null;
}

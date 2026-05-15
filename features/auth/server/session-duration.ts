import "server-only";

import { env } from "@/core/config/env";

const MIN_EXPIRES_MS = 5 * 60 * 1000;
/** Firebase Auth session cookie maximum lifetime (14 days). */
const MAX_EXPIRES_MS = 14 * 24 * 60 * 60 * 1000;

export function resolveSessionCookieExpiresInMs(): number {
  const desired = env.AUTH_TOKEN_MAX_AGE_SECONDS * 1000;
  return Math.min(MAX_EXPIRES_MS, Math.max(MIN_EXPIRES_MS, desired));
}

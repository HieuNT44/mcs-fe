/**
 * Centralized environment variables for the client and server.
 * Reading env from a single module makes it trivial to add
 * runtime validation (e.g. zod) later without touching call sites.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.API_BASE_URL ??
  "http://localhost:8000/api";

const AUTH_TOKEN_COOKIE = "auth-token";

const AUTH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/** Firestore collection for app user profiles (role + scope), keyed by Auth uid. */
const FIREBASE_USER_PROFILES_COLLECTION =
  process.env.FIREBASE_USER_PROFILES_COLLECTION ?? "userProfiles";

export const env = {
  API_BASE_URL,
  AUTH_TOKEN_COOKIE,
  AUTH_TOKEN_MAX_AGE_SECONDS,
  FIREBASE_USER_PROFILES_COLLECTION,
} as const;

export type Env = typeof env;

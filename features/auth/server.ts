import "server-only";

/**
 * Server-only public API for the auth feature.
 *
 * Server Components should import server-only helpers (e.g. session
 * resolution, current-user fetch) from this entry — never from the
 * top-level `@/features/auth` barrel, because that one is also
 * consumed by Client Components.
 */
export { getCurrentUser } from "./actions/get-current-user";
export { readSessionToken } from "./actions/_session";

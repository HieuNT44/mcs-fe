import type { AccessLevel } from "@/features/auth/types";

/**
 * Three navigation personas used in the authenticated shell.
 * Maps Firestore `accessLevel` (0–3) to menu sets; levels 0 and 1 share the division menu for now.
 */
export type AppRole = "division" | "area" | "homucho";

export function resolveAppRole(accessLevel: AccessLevel): AppRole {
  if (accessLevel === 0 || accessLevel === 1) {
    return "division";
  }
  if (accessLevel === 2) {
    return "area";
  }
  return "homucho";
}

export function appRoleLabelJa(role: AppRole): string {
  switch (role) {
    case "division":
      return "全社・事業部";
    case "area":
      return "エリア";
    case "homucho":
      return "施設";
    default:
      return "";
  }
}

/** Default header avatar image per navigation persona (see `public/avatars/`). */
export function defaultAvatarSrcForAppRole(role: AppRole): string {
  switch (role) {
    case "division":
      return "/avatars/role-division.png";
    case "area":
      return "/avatars/role-area.png";
    case "homucho":
      return "/avatars/role-homucho.png";
    default:
      return "/avatars/role-division.png";
  }
}

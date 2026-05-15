/**
 * Public type contracts for the auth feature.
 * Treat these as the single source of truth — when the backend shape
 * changes, only this file (and the validators) need to be updated.
 */

/** Organization access tier (0 = highest). Synced with Firestore `userProfiles`. */
export type AccessLevel = 0 | 1 | 2 | 3;

export type User = {
  id: string;
  email: string;
  fullName: string;
  accessLevel: AccessLevel;
  /** Division identifiers this user may access (empty for level 0). */
  divisionIds: string[];
  /** Area identifiers (level 2+ when used; may be empty). */
  areaIds: string[];
  /** Facility identifiers for Homucho (level 3) or denormalized lists. */
  facilityIds: string[];
  avatarUrl?: string | null;
  /** Phone number for internal contact (Firestore `userProfiles`). */
  phone: string;
  /** Optional contact email distinct from login email; empty means unset. */
  contactEmail: string | null;
  /** Mailing or contact address (Firestore `userProfiles`). */
  address: string;
  /** Job title / role label shown in the portal UI. */
  jobTitle: string;
  /** ISO 8601 from Firestore `updatedAt` when present. */
  updatedAt: string | null;
};

export type AuthSession = {
  user: User;
  accessToken: string;
  expiresAt: string;
};

export type LoginInput = {
  email: string;
  password: string;
  remember?: boolean;
};

export type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type ForgotPasswordInput = {
  email: string;
};

export type ActionFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionSuccess<T> = {
  ok: true;
  data: T;
};

export type ActionResult<T> = ActionSuccess<T> | ActionFailure;

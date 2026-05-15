import type { User } from "../types";

export type FacilityScope = {
  id: string;
  divisionId?: string;
  areaId?: string;
};

/**
 * Returns whether the user may access a facility record for UI / API checks.
 * Level 0: all. Level 1: by division. Level 2: by area or explicit facility list. Level 3: by facility id.
 */
export function userCanAccessFacility(user: User, facility: FacilityScope): boolean {
  if (user.accessLevel === 0) {
    return true;
  }
  if (user.accessLevel === 3) {
    return user.facilityIds.includes(facility.id);
  }
  if (user.accessLevel === 2) {
    if (user.facilityIds.length > 0 && user.facilityIds.includes(facility.id)) {
      return true;
    }
    if (facility.areaId && user.areaIds.includes(facility.areaId)) {
      return true;
    }
    return false;
  }
  if (user.accessLevel === 1) {
    if (!facility.divisionId) {
      return false;
    }
    return user.divisionIds.includes(facility.divisionId);
  }
  return false;
}

export function accessLevelLabelJa(level: User["accessLevel"]): string {
  switch (level) {
    case 0:
      return "役員・全社";
    case 1:
      return "事業部GM";
    case 2:
      return "エリアマネージャー";
    case 3:
      return "施設長（ホーム長）";
    default:
      return "不明";
  }
}

/** Working scope summary for profile dropdown (division / area / facility IDs until labels exist). */
export function userScopeSummaryJa(user: User): string {
  switch (user.accessLevel) {
    case 0:
      return "全社";
    case 1:
      return user.divisionIds.length > 0
        ? `事業部 ID: ${user.divisionIds.join(", ")}`
        : "担当事業部: 未設定";
    case 2: {
      const parts: string[] = [];
      if (user.areaIds.length > 0) {
        parts.push(`エリア ID: ${user.areaIds.join(", ")}`);
      }
      if (user.facilityIds.length > 0) {
        parts.push(`施設 ID: ${user.facilityIds.join(", ")}`);
      }
      return parts.length > 0 ? parts.join(" / ") : "担当エリア・施設: 未設定";
    }
    case 3:
      return user.facilityIds.length > 0
        ? `施設 ID: ${user.facilityIds.join(", ")}`
        : "担当施設: 未設定";
    default:
      return "—";
  }
}

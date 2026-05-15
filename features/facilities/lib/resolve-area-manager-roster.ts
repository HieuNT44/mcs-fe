import type { FacilityRoster27Area } from "../types/facility-roster-27";

import areaIdToNameJa from "@/data/facilities/area-id-to-name-ja.json";

import { facilityRoster27 } from "./facility-roster-27-data";

const ID_MAP = areaIdToNameJa as Readonly<Record<string, string>>;

/**
 * Map Firestore `userProfiles.areaIds` entries to a roster area (Japanese `areaNameJa`).
 * Supports `area-*` keys from account sheets and direct `areaNameJa` when IDs match roster labels.
 */
export function resolveRosterAreaForAreaManager(areaIds: readonly string[]): FacilityRoster27Area | null {
  const areas = facilityRoster27.areas;
  for (const raw of areaIds) {
    const id = raw.trim();
    if (id === "") {
      continue;
    }
    const nameJa = ID_MAP[id] ?? id;
    const hit = areas.find((a) => a.areaNameJa === nameJa);
    if (hit !== undefined) {
      return hit;
    }
  }
  return null;
}

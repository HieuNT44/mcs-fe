import type { FacilityRoster27Payload } from "../types/facility-roster-27";

import rosterJson from "@/data/facilities/facility-roster-27.json";

export const facilityRoster27: FacilityRoster27Payload = rosterJson as FacilityRoster27Payload;

/** Labels/values for survey area filters (same roster as `/facilities/roster`). */
export function getFacilityRosterAreaFilterOptions(): ReadonlyArray<{ value: string; label: string }> {
  return facilityRoster27.areas.map((a) => ({
    value: a.areaNameJa,
    label: a.areaNameJa,
  }));
}

import type { FacilityRoster27Area, FacilityRoster27Facility } from "../types/facility-roster-27";

import { facilityRoster27 } from "./facility-roster-27-data";
import { FACILITY_ID_ROSTER_HINTS } from "./facility-id-roster-hints";

export type HomuchoRosterBinding = {
  readonly rosterArea: FacilityRoster27Area;
  readonly rosterFacility: FacilityRoster27Facility;
  readonly matchedFacilityId: string;
};

function findFacilityInAreas(
  areaNameJa: string,
  facilityName: string,
): { area: FacilityRoster27Area; facility: FacilityRoster27Facility } | null {
  const area = facilityRoster27.areas.find((a) => a.areaNameJa === areaNameJa);
  if (area === undefined) {
    return null;
  }
  const facility = area.facilities.find((f) => f.facilityName === facilityName);
  if (facility === undefined) {
    return null;
  }
  return { area, facility };
}

/**
 * Resolves a profile `facilityIds` entry to a roster area + facility using the static hint map.
 */
export function resolveHomuchoRosterBindingForFacilityId(facilityId: string): HomuchoRosterBinding | null {
  const id = facilityId.trim();
  if (id === "") {
    return null;
  }
  const hint = FACILITY_ID_ROSTER_HINTS[id];
  if (hint === undefined) {
    return null;
  }
  const hit = findFacilityInAreas(hint.areaNameJa, hint.facilityName);
  if (hit === null) {
    return null;
  }
  return {
    rosterArea: hit.area,
    rosterFacility: hit.facility,
    matchedFacilityId: id,
  };
}

/**
 * Returns all roster bindings for the given facility id list (order preserved, duplicates skipped).
 */
export function listHomuchoRosterBindings(facilityIds: readonly string[]): HomuchoRosterBinding[] {
  const seen = new Set<string>();
  const out: HomuchoRosterBinding[] = [];
  for (const raw of facilityIds) {
    const b = resolveHomuchoRosterBindingForFacilityId(raw);
    if (b === null) {
      continue;
    }
    const key = `${b.rosterArea.areaNameJa}\u0000${b.rosterFacility.facilityName}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(b);
  }
  return out;
}

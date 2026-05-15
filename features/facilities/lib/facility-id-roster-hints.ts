/**
 * Maps Firestore `userProfiles.facilityIds` entries to roster Japanese labels.
 * Extend when onboarding new demo / production facility IDs.
 */
export type FacilityIdRosterHint = {
  readonly areaNameJa: string;
  readonly facilityName: string;
};

export const FACILITY_ID_ROSTER_HINTS: Readonly<Record<string, FacilityIdRosterHint>> = {
  "facility-gh254": { areaNameJa: "東京・神奈川第1", facilityName: "江戸川鹿骨" },
  "facility-edogawa-shikaku": { areaNameJa: "東京・神奈川第1", facilityName: "江戸川鹿骨" },
  "facility-katsushika-akudo": { areaNameJa: "東京・神奈川第1", facilityName: "葛飾奥戸" },
};

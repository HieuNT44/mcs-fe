export type FacilityRoster27Facility = {
  index: number;
  facilityName: string;
  facilityType: string;
  homeLeader: string;
  deputy: string;
};

export type FacilityRoster27Area = {
  sectionTitle: string;
  areaNameJa: string;
  areaManager: string;
  facilityCountDeclared: number;
  facilityCountParsed: number;
  facilities: readonly FacilityRoster27Facility[];
};

export type FacilityRoster27Payload = {
  source: string;
  generatedNote: string;
  areaCount: number;
  totalFacilities: number;
  areas: readonly FacilityRoster27Area[];
};

export type SurveyorStatus = 'Active' | 'Inactive' | 'OnBreak';
export type SurveyorType = 'Car' | 'Motorcycle';
export type CaseStatus =
  | 'Registered'
  | 'Assigned'
  | 'Arrived'
  | 'Closed'
  | 'Rejected'
  | 'Duplicate';
export type CaseTypes = 'Normal' | 'RMS';

export enum SurveyorStatusEnum {
  Active = 1,
  Inactive = 2,
  OnBreak = 3,
}

export enum SurveyorTypeEnum {
  Car = 1,
  Motorcycle = 2,
}

export enum CaseStatusEnum {
  Registered = 1,
  Assigned = 2,
  Arrived = 3,
  Closed = 4,
  Rejected = 5,
  Duplicate = 6,
}

export enum CaseTypeEnum {
  All = 0,
  Normal = 1,
  RMS = 2,
}
export interface LatLongCoordinate {
  selectedSurveyorId?: string;
  selectedCaseId?: string;
  long: number;
  lat: number;
}
export interface DashboardMetrics {
  totalSurveyors: number;
  activeSurveyors: number;
  offlineSurveyors: number;
  onBreakSurveyors: number;
  assignedSurveyors: number;
  totalCases: number;
  averageResponseTimeSeconds: number;
  lastUpdatedUtc: string;
}

export interface FiltersModel {
  cityId: number;
  zoneId: number;
  subzoneId: number;
  caseType?: number;

  city?: City | null;
  zone?: Zone | null;
  subzone?: Subzone | null;
  search?: string;
}

// export interface Surveyor {
//   id: string;
//   name: string;
//   status: number;
//   VehicleType: number;
//   latitude: number;
//   longitude: number;
//   assignedCaseCount: number;
//   cityId: number;
//   zoneId: number;
//   subzoneId: number;
// }

export interface Surveyor {
  id: string;
  name?: string;
  status: number;
  vehicleType: number;

  latitude: number;
  longitude: number;

  assignedCaseCount?: number;

  cityId?: number;
  cityNameAr?: string;
  cityNameEn?: string;

  zoneId?: number;
  zoneNameAr?: string;
  zoneNameEn?: string;

  subzoneId?: number;
  subZoneNameAr?: string;
  subZoneNameEn?: string;
}

export interface CaseItem {
  id: string;
  caseNumber: string;
  status: number;
  caseType: number;
  latitude: number;
  longitude: number;
  assignedSurveyorId?: string | null;
  createdTimeUtc: string;
  registrationTimeUtc?: string;
  assignedSurveyorName?: string;
  assignmentTimeUtc?: string | null;
  arrivalTimeUtc?: string | null;
  closedTimeUtc?: string | null;
  cityId: number;
  zoneId: number;
  subzoneId: number;
  etaMinutes?: number | null;
  cityNameEn?: string;
  cityNameAr?: string;
  zoneNameEn?: string;
  zoneNameAr?: string;
  subZoneNameEn?: string;
  subZoneNameAr?: string;
}

export interface LocationOption {
  id: number;
  name: string;
  nameAr?: string;
  latitude: number;
  longitude: number;
}
export interface AssignCase {
  caseId: string;
  newSurveyorId: string;
  reasonCode?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
}

export interface GeoFilterLookup {
  cities: LocationOption[];
  zones: LocationOption[];
  subzones: LocationOption[];
  casesType?: LocationOption[];
}

export interface City {
  id: number;
  englishName: string;
  arabicName: string;
  shortName: string;
  latitude: number;
  longitude: number;
}

export interface Zone {
  id: number;
  cityId: number;
  englishName: string;
  arabicName: string;
  latitude: number;
  longitude: number;
}

export interface Subzone {
  id: number;
  zoneId: number;
  englishName: string;
  arabicName: string;
  latitude: number;
  longitude: number;
}

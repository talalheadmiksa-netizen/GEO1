export type SurveyorStatus = 'Active' | 'Inactive' | 'OnBreak';
export type SurveyorType = 'Car' | 'Motorcycle';
export type CaseStatus = 'Registered' | 'Assigned' | 'Arrived' | 'Closed' | 'Rejected' | 'Duplicate';
export type CaseType = 'Normal' | 'RMS';

export interface DashboardMetrics {
  totalSurveyors: number;
  activeSurveyors: number;
  onBreakSurveyors: number;
  totalCases: number;
  averageResponseTimeSeconds: number;
  lastUpdatedUtc: string;
}

export interface FiltersModel {
  cityId: number | null;
  zoneId: number;
  subzoneId: number;
  caseType: CaseType | 'All';
}

export interface Surveyor {
  id: string;
  name: string;
  status: SurveyorStatus;
  VehicleType: SurveyorType;
  latitude: number;
  longitude: number;
  assignedCaseCount: number;
  cityId: number;
  zoneId: number;
  subzoneId: number;
}

export interface CaseItem {
  id: string;
  caseNumber: string;
  status: CaseStatus;
  caseType: CaseType;
  latitude: number;
  longitude: number;
  assignedSurveyorId?: string | null;
  createdTimeUtc: string;
  assignmentTimeUtc?: string | null;
  arrivalTimeUtc?: string | null;
  cityId: number;
  zoneId: number;
  subzoneId: number;
}

export interface LocationOption {
  id: number | null;
  name: string;
}

export interface GeoFilterLookup {
  cities: LocationOption[];
  zones: LocationOption[];
  subzones: LocationOption[];
}

export interface City {
  id: number | null;
  englishName: string;
  arabicName: string;
  shortName: string;
}

export interface Zone {
  id: number;
  cityId: number;
  englishName: string;
  arabicName: string;
}

export interface Subzone {
  id: number;
  zoneId: number;
  englishName: string;
  arabicName: string;
}
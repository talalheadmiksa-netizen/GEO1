export type SurveyorStatus = 'Active' | 'Inactive' | 'OnBreak';
export type SurveyorType = 'Car' | 'Motorcycle';
export type CaseStatus = 'Registered' | 'Assigned' | 'Arrived' | 'Closed' | 'Rejected' | 'Duplicate';
export type CaseType = 'Normal' | 'RMS';

export interface DashboardMetrics {
  totalSurveyors: number;
  activeSurveyors: number;
  onBreakSurveyors: number;
  totalCases: number;
  avgResponseTimeSeconds: number;
  lastUpdatedUtc: string;
}

export interface FiltersModel {
  cityId: string;
  zoneId: string;
  subzoneId: string;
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
  id: string;
  name: string;
}

export interface GeoFilterLookup {
  cities: LocationOption[];
  zones: LocationOption[];
  subzones: LocationOption[];
}

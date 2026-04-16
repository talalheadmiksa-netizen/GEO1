export interface DashboardMetricsDto {
  totalSurveyors: number;
  totalCases: number;
  averageResponseTimeSeconds: number;
  activeSurveyors: number;
  lastUpdatedUtc: string;
}

export interface SurveyorMapDto {
  surveyorId: string;
  name: string;
  status: number | string;
  vehicleType: string;
  assignedCaseCount: number;
  latitude: number;
  longitude: number;
  cityId: number;
  zoneId: number;
  subzoneId: number;
}

export interface CaseMapDto {
  caseId: string;
  caseNumber: string;
  caseType: string;
  status: number | string;
  assignedSurveyorId?: string | null;
  latitude: number;
  longitude: number;
  cityId: number;
  zoneId: number;
  subzoneId: number;
}

export interface MapStateDto {
  surveyors: SurveyorMapDto[];
  cases: CaseMapDto[];
}

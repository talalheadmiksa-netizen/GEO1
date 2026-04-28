export interface AuditTrailResponse<T> {
  auditTrailLogs: AuditTrailLog<T>[];
  summary: AuditSummary;
}

export interface AuditTrailLog<T> {
  id: number;
  eventType: string;
  entityId: string;
  entityType: string;
  performedBy: string;
  performedAtUtc: string;
  description: string;
  dataJson: T | null;
}

export interface AuditSummary {
  entity: string;
  currentStatus: string;
  totalEvents: number;
  firstEvent: string;
  lastEvent: string;
}

export interface CaseAuditData {
  id: string;
  caseNumber: string;
  status: number;
  caseType: number;
  assignedSurveyorId: string;
  assignedSurveyorName: string | null;
  latitude: number;
  longitude: number;
  cityId: number;
  cityNameAr: string;
  cityNameEn: string;
  zoneId: number;
  zoneNameAr: string;
  zoneNameEn: string;
  subzoneId: number;
  subZoneNameAr: string;
  subZoneNameEn: string;
  registrationTimeUtc: string;
  assignmentTimeUtc: string | null;
  arrivalTimeUtc: string | null;
  closedTimeUtc: string | null;
  etaMinutes: number;
  distanceFromSurveyorKm: number;
  priority: number;
}
export interface SurveyorAuditData {
  id: string;
  name: string;
  status: number;
  vehicleType: number;
  latitude: number;
  longitude: number;
  assignedCaseCount: number;
  cityId: number;
  cityNameAr: string;
  cityNameEn: string;
  zoneId: number;
  zoneNameAr: string;
  zoneNameEn: string;
  subzoneId: number;
  subZoneNameAr: string;
  subZoneNameEn: string;
  lastLocationUpdateUtc: string | null;
}


export type AuditEntityType = 'Surveyor' | 'Case';
export type AuditSeverity = 'Info' | 'Success' | 'Warning' | 'Error';
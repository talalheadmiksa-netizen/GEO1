import { DashboardMetrics, SurveyorStatus, SurveyorType, CaseStatus, CaseType } from './domain.models';

export type RealtimeMessageType = 'SurveyorLocation' | 'SurveyorEvent' | 'CaseEvent' | 'DashboardMetrics';

export interface RealtimeEnvelope<T> {
  messageType: RealtimeMessageType;
  payload: T;
}

export interface SurveyorLocationMessage {
  surveyorId: string;
  latitude: number;
  longitude: number;
  status: SurveyorStatus;
  vehicleType: SurveyorType;
  assignedCaseCount: number;
}

export interface SurveyorEventMessage {
  surveyorId: string;
  status: SurveyorStatus;
  assignedCaseCount: number;
  vehicleType: SurveyorType;
}

export interface CaseEventMessage {
  caseId: string;
  caseNumber: string;
  status: CaseStatus;
  caseType: CaseType;
  latitude: number;
  longitude: number;
  assignedSurveyorId?: string | null;
  assignmentTimeUtc?: string | null;
  arrivalTimeUtc?: string | null;
}

export type DashboardMetricsMessage = DashboardMetrics;

import { DashboardMetrics, SurveyorStatus, SurveyorType, CaseStatus, CaseType } from './domain.models';

export type RealtimeMessageType =
  | 'SurveyorLocation'
  | 'SurveyorEvent'
  | 'CaseEvent'
  | 'DashboardMetrics';

export interface RealtimeEnvelope<T> {
  MessageType: RealtimeMessageType;
  Payload: T;
}

export interface SurveyorLocationMessage {
  SurveyorId: string;
  Latitude: number;
  Longitude: number;
  Status: number;
  VehicleType: number;
  AssignedCaseCount: number;
}

export interface SurveyorEventMessage {
  SurveyorId: string;
  Status: number;
  AssignedCaseCount: number;
  VehicleType: number;
}

export interface CaseEventMessage {
  CaseId: string;
  CaseNumber: string;
  Status: number;
  CaseType: number;
  Latitude: number;
  Longitude: number;
  AssignedSurveyorId?: string | null;
  AssignmentTimeUtc?: string | null;
  ArrivalTimeUtc?: string | null;
}

export type DashboardMetricsMessage = DashboardMetrics;
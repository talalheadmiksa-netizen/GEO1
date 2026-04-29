import { CaseAuditData, SurveyorAuditData } from './audit-trails.model';

export enum EntityType {
  SurveyorEntity = 1,
  CaseEntity = 2,
}

export interface TimelineDataMap {
  [EntityType.CaseEntity]: CaseAuditData;
  [EntityType.SurveyorEntity]: SurveyorAuditData;
}

export interface AuditTimelineEventDto {
  auditTrailId: number;
  eventType: string;
  eventTime: string;
  severity: string;
  displaySeverity: string;
  displayTitle: string;
  displayDescription: string;
  payload: Record<string, unknown> | null;
  dotClass: string;
  severityClass: string;
  formattedPayloadEntries: { label: string; displayValue: string }[];
}

export interface DisplayEvent extends AuditTimelineEventDto {
  showSeparator: boolean;
  formattedDate: string;
}

export interface AuditTimelineResponseDto {
  entityId: string;
  entityType: string;
  currentStatus: string;
  totalEvents: number;
  firstEventTime: string;
  lastEventTime: string;
  events: AuditTimelineEventDto[];
}

export interface AuditSummaryData {
  entityTypeLabel: string;
  statusLabel: string;
  lifecycleBadgeClass: Record<string, boolean>;
  lifecycleQualityLabel: string;
  durationText: string;
}

export interface FilterValues {
  entityType: number;
  entityId: string;
  fromDate: string;
  toDate: string;
  selectedEventType: string;
}

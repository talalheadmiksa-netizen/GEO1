export type AuditEntityType = 'Surveyor' | 'Case';
export type AuditSeverity = 'Info' | 'Success' | 'Warning' | 'Error';

export interface AuditTimelineResponseDto {
  entityType: AuditEntityType | string;
  entityId: string;
  currentStatus?: string;
  totalEvents: number;
  firstEventTime?: string;
  lastEventTime?: string;
  events: AuditTimelineEventDto[];
}

export interface AuditTimelineEventDto {
  auditTrailId: number;
  eventType: string;
  eventTime: string;
  displayTitle: string;
  displayDescription: string;
  severity: AuditSeverity | string;
  sourceService?: string;
  payload?: unknown;
  correlationId?: string;
  journeyId?: string;
  caseId?: string;
  surveyorId?: string;
}

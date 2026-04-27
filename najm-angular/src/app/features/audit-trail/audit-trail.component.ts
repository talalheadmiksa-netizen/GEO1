import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, JsonPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

import {
  AuditEntityType,
  AuditTimelineEventDto,
  AuditTimelineResponseDto
} from './audit-trail.models';
import { AuditTrailService } from './audit-trail.service';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { AppPageHeaderComponent } from '../../layout/app-page-header/app-page-header.component';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';
import { LanguageService } from '../../core/language.service';

type AuditViewMode = 'timeline' | 'table';

@Component({
  selector: 'app-audit-trail',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, JsonPipe, SidebarComponent, AppPageHeaderComponent , CustomSelectComponent],
  templateUrl: './audit-trail.component.html',
  styleUrls: ['./audit-trail.component.scss']
})
export class AuditTrailComponent {

  public ls:LanguageService = inject(LanguageService)
  entityType: AuditEntityType = 'Surveyor';
  entityId = '';
  fromDate = '';
  toDate = '';
  selectedEventType = '';
  selectedSeverity = '';

  activeView: AuditViewMode = 'timeline';

  public entityTypes = [
    {name:"Surveyor" , id:1},
    {name:"Case" , id:2}
  ]

  loading = false;
  errorMessage = '';

  result = signal<AuditTimelineResponseDto | undefined>(undefined);
  expandedPayloadId = signal<number | undefined>(undefined);
  selectedEvent = signal<AuditTimelineEventDto | undefined>(undefined);

  readonly eventTypeOptions = computed(() => {
    const events = this.result()?.events ?? [];
    return Array.from(new Set(events.map(e => e.eventType).filter(Boolean))).sort();
  });

  readonly filteredEvents = computed(() => {
    const events = this.result()?.events ?? [];

    return events.filter(event => {
      const eventTypeMatch =
        !this.selectedEventType || event.eventType === this.selectedEventType;

      const severityMatch =
        !this.selectedSeverity ||
        (event.severity || '').toLowerCase() === this.selectedSeverity.toLowerCase();

      return eventTypeMatch && severityMatch;
    });
  });

  readonly groupedEvents = computed(() => {
    const groups = new Map<string, AuditTimelineEventDto[]>();

    for (const event of this.filteredEvents()) {
      const groupKey =
        event.journeyId ||
        event.caseId ||
        event.correlationId ||
        'General Lifecycle';

      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey)!.push(event);
    }

    return Array.from(groups.entries()).map(([key, events]) => ({
      key,
      events
    }));
  });

  constructor(private readonly auditTrailService: AuditTrailService) {}

  loadTimeline(): void {
    this.errorMessage = '';

    if (!this.entityId.trim()) {
      this.errorMessage = 'Please enter a Surveyor ID or Case ID.';
      return;
    }

    this.loading = true;
    this.result.set(undefined);
    this.expandedPayloadId.set(undefined);
    this.selectedEvent.set(undefined);
    this.selectedEventType = '';
    this.selectedSeverity = '';

    this.auditTrailService
      .getTimeline(this.entityType, this.entityId.trim(), this.fromDate, this.toDate)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: response => {
          response.events = [...(response.events ?? [])].sort(
            (a, b) => new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime()
          );
          this.result.set(response);
        },
        error: error => {
          console.error('Failed to load audit trail', error);
          this.errorMessage =
            'Failed to load audit trail timeline. Please check the API URL and backend response.';
        }
      });
  }

  setView(view: AuditViewMode): void {
    this.activeView = view;
  }

  clearFilters(): void {
    this.selectedEventType = '';
    this.selectedSeverity = '';
  }

  togglePayload(event: AuditTimelineEventDto): void {
    if (this.expandedPayloadId() === event.auditTrailId) {
      this.expandedPayloadId.set(undefined);
      this.selectedEvent.set(undefined);
      return;
    }

    this.expandedPayloadId.set(event.auditTrailId);
    this.selectedEvent.set(event);
  }

  isPayloadExpanded(eventId: number): boolean {
    return this.expandedPayloadId() === eventId;
  }

getSeverityClass(severity: string | undefined) {
  if (!severity) return '';
  return {
    'bg-blue-100 text-blue-700': severity === 'Info',
    'bg-green-100 text-green-700': severity === 'Success',
    'bg-yellow-100 text-yellow-700': severity === 'Warning',
    'bg-red-100 text-red-700': severity === 'Error',
  };
}

  getEventIcon(event: AuditTimelineEventDto): string {
    const type = event.eventType?.toLowerCase() || '';

    if (type.includes('online')) return '🟢';
    if (type.includes('offline')) return '⚫';
    if (type.includes('break')) return '☕';
    if (type.includes('journey') || type.includes('trip')) return '🚗';
    if (type.includes('arrived') || type.includes('reach')) return '📍';
    if (type.includes('assigned')) return '👤';
    if (type.includes('closed')) return '✅';
    if (type.includes('created')) return '🆕';
    if (type.includes('location')) return '🧭';
    if (type.includes('fallback')) return '🔁';

    return '📌';
  }

  getDurationText(): string {
    const current = this.result();

    if (!current?.firstEventTime || !current?.lastEventTime) return '-';

    const start = new Date(current.firstEventTime).getTime();
    const end = new Date(current.lastEventTime).getTime();

    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '-';

    const diffMinutes = Math.floor((end - start) / 60000);

    if (diffMinutes < 1) return '< 1 min';
    if (diffMinutes < 60) return `${diffMinutes} min`;

    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;

    if (hours < 24) return `${hours}h ${minutes}m`;

    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;

    return `${days}d ${remainingHours}h ${minutes}m`;
  }

  getPayloadPreview(payload: unknown): string {
    if (!payload) return '-';

    try {
      const text = JSON.stringify(payload);
      return text.length > 120 ? `${text.slice(0, 120)}...` : text;
    } catch {
      return String(payload);
    }
  }

  getLifecycleQualityLabel(): string {
    const events = this.result()?.events ?? [];

    if (events.length === 0) return 'No events';

    const hasError = events.some(e => (e.severity || '').toLowerCase() === 'error');
    const hasWarning = events.some(e => (e.severity || '').toLowerCase() === 'warning');

    if (hasError) return 'Needs review';
    if (hasWarning) return 'Warning observed';

    return 'Healthy lifecycle';
  }

  exportCurrentJson(): void {
    const current = this.result();
    if (!current) return;

    const blob = new Blob([JSON.stringify(current, null, 2)], {
      type: 'application/json'
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = `audit-trail-${current.entityType}-${current.entityId}.json`;
    anchor.click();

    URL.revokeObjectURL(url);
  }

  trackByAuditId(index: number, event: AuditTimelineEventDto): number {
    return event.auditTrailId;
  }

  trackByGroup(index: number, group: { key: string }): string {
    return group.key;
  }
}

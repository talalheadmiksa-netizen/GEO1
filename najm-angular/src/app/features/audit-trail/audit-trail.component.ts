import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

import { AuditTrailService } from './audit-trail.service';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { AppPageHeaderComponent } from '../../layout/app-page-header/app-page-header.component';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';
import { LanguageService } from '../../core/language.service';

type AuditViewMode = 'timeline' | 'table';

interface AuditTimelineEventDto {
  auditTrailId: number;
  eventType: string;
  eventTime: string;
  severity: string;
  displayTitle: string;
  displayDescription: string;
  payload: any;
}

interface AuditTimelineResponseDto {
  entityId: string;
  entityType: string;
  currentStatus: string;
  totalEvents: number;
  firstEventTime: string;
  lastEventTime: string;
  events: AuditTimelineEventDto[];
}

@Component({
  selector: 'app-audit-trail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DatePipe,
    SidebarComponent,
    AppPageHeaderComponent,
    CustomSelectComponent
  ],
  templateUrl: './audit-trail.component.html',
})
export class AuditTrailComponent implements OnInit {

  private auditService = inject(AuditTrailService);
  public ls = inject(LanguageService);

  // 🔹 Filters
  entityType: number | null = null;
  entityId = '';
  fromDate = '';
  toDate = '';
  selectedEventType = '';
  selectedSeverity = '';

  activeView: AuditViewMode = 'timeline';

  entityTypes = [
    { name: 'Surveyor', id: 1 },
    { name: 'Case', id: 2 }
  ];

  eventTypes: any[] = [];

  loading = false;
  errorMessage = '';

  result = signal<AuditTimelineResponseDto | undefined>(undefined);

  ngOnInit(): void {
    this.getEvents();
  }

  // 🔥 LOAD
  loadTimeline(): void {
    this.errorMessage = '';

    if (!this.entityType) {
      this.errorMessage = 'Please select entity type';
      return;
    }

    if (!this.entityId.trim()) {
      this.errorMessage = 'Please enter Entity ID';
      return;
    }

    this.loading = true;
    this.result.set(undefined);

    this.auditService.getTimeline(
      this.entityType,
      this.entityId,
      this.fromDate,
      this.toDate,
      this.selectedEventType,
      this.selectedSeverity
    )
    .pipe(finalize(() => (this.loading = false)))
    .subscribe({
      next: (res: any) => {
        this.result.set(this.mapResponse(res));
      },
      error: () => {
        this.errorMessage = 'Failed to load timeline';
      }
    });
  }

  // 🔥 MAPPING
  private mapResponse(res: any): AuditTimelineResponseDto {
    const events = (res.auditTrailLogs || [])
      .map((e: any) => this.mapEvent(e))
      .sort((a: any, b: any) =>
        new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime()
      );

    return {
      entityId: res.auditTrailLogs?.[0]?.entityId,
      entityType: res.summary?.entity,
      currentStatus: res.summary?.currentStatus,
      totalEvents: res.summary?.totalEvents,
      firstEventTime: events[0]?.eventTime,
      lastEventTime: events[events.length - 1]?.eventTime,
      events
    };
  }

  private mapEvent(e: any): AuditTimelineEventDto {
    return {
      auditTrailId: e.id,
      eventType: e.eventType,
      eventTime: e.performedAtUtc,
      severity: this.resolveSeverity(e.eventType),
      displayTitle: this.getTitle(e),
      displayDescription: e.description,
      payload: e.dataJson
    };
  }

  private resolveSeverity(eventType: string): string {
    const t = eventType?.toLowerCase() || '';

    if (t.includes('error')) return 'Error';
    if (t.includes('warning')) return 'Warning';
    if (t.includes('created')) return 'Success';
    if (t.includes('closed')) return 'Success';

    return 'Info';
  }

  private getTitle(e: any): string {
    if (!e.dataJson) return e.eventType;

    if (e.entityType === 'CaseEntity') {
      return `Case ${e.dataJson.caseNumber}`;
    }

    if (e.entityType === 'SurveyorEntity') {
      return `Surveyor ${e.dataJson.name}`;
    }

    return e.eventType;
  }

  // 🔥 FILTERED EVENTS
  readonly filteredEvents = computed(() => {
    const events = this.result()?.events ?? [];

    return events.filter(event => {
      const typeMatch =
        !this.selectedEventType || event.eventType === this.selectedEventType;

      const severityMatch =
        !this.selectedSeverity || event.severity === this.selectedSeverity;

      return typeMatch && severityMatch;
    });
  });

  // 🔥 UI HELPERS
  getSeverityClass(severity: any) {
    return {
      'bg-blue-100 text-blue-700': severity === 'Info',
      'bg-green-100 text-green-700': severity === 'Success',
      'bg-yellow-100 text-yellow-700': severity === 'Warning',
      'bg-red-100 text-red-700': severity === 'Error',
    };
  }

  getEventIcon(event: AuditTimelineEventDto): string {
    const t = event.eventType.toLowerCase();

    if (t.includes('created')) return '🆕';
    if (t.includes('assigned')) return '👤';
    if (t.includes('closed')) return '✅';

    return '📌';
  }

  getEvents() {
    this.auditService.getEvents().subscribe((res: any) => {
      this.eventTypes = res.map((v: any) => ({
        name: v,
        value: v
      }));
    });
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


  getLifecycleQualityLabel(): string {
    const events = this.result()?.events ?? [];

    if (events.length === 0) return 'No events';

    const hasError = events.some(e => (e.severity || '').toLowerCase() === 'error');
    const hasWarning = events.some(e => (e.severity || '').toLowerCase() === 'warning');

    if (hasError) return 'Needs review';
    if (hasWarning) return 'Warning observed';

    return 'Healthy lifecycle';
  }
}
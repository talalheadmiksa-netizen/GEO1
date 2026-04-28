import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs/operators';

import { AuditTrailService } from '../../services/audit-trail.service';
import { SidebarComponent } from '../../../../layout/sidebar/sidebar.component';
import { AppPageHeaderComponent } from '../../../../layout/app-page-header/app-page-header.component';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';
import { DatePickerComponent } from '../../../../ui-system/date-picker/date-picker.component';
import { LanguageService } from '../../../../core/language.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';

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
    CustomSelectComponent,
    DatePickerComponent,
    TranslatePipe,
  ],
  templateUrl: './audit-trail.component.html',
})
export class AuditTrailComponent implements OnInit {

  private auditService = inject(AuditTrailService);
  public ls = inject(LanguageService);

  // ── Filters ───────────────────────────────────────────────
  entityType: number | null = null;
  entityId = '';
  fromDate = '';
  toDate = '';
  selectedEventType = '';
  selectedSeverity = '';

  activeView: AuditViewMode = 'timeline';

  entityTypes = [
    { name: 'Surveyor', nameAr: 'معاين', id: 1 },
    { name: 'Case',     nameAr: 'حادثة',  id: 2 },
  ];

  eventTypes: any[] = [];

  loading = false;
  errorMessage = '';

  result = signal<AuditTimelineResponseDto | undefined>(undefined);

  // ── Lifecycle ──────────────────────────────────────────────
  ngOnInit(): void {
    this.getEvents();
  }

  // ── Timeline load ──────────────────────────────────────────
  loadTimeline(): void {
    this.errorMessage = '';

    if (!this.entityType) {
      this.errorMessage = this.ls.instant('audit.errorEntityType');
      return;
    }

    if (!this.entityId.trim()) {
      this.errorMessage = this.ls.instant('audit.errorEntityId');
      return;
    }

    this.loading = true;
    this.result.set(undefined);

    const fromIso = this.fromDate
      ? new Date(this.fromDate + 'T00:00:00').toISOString()
      : '';
    const toIso = this.toDate
      ? new Date(this.toDate + 'T23:59:59.999').toISOString()
      : '';

    this.auditService.getTimeline(
      this.entityType,
      this.entityId,
      fromIso,
      toIso,
      this.selectedEventType,
      this.selectedSeverity
    )
    .pipe(finalize(() => (this.loading = false)))
    .subscribe({
      next: (res: any) => this.result.set(this.mapResponse(res)),
      error: () => { this.errorMessage = this.ls.instant('audit.errorLoadingTimeline'); }
    });
  }

  private mapResponse(res: any): AuditTimelineResponseDto {
    const events = (res.auditTrailLogs || [])
      .map((e: any) => this.mapEvent(e))
      .sort((a: any, b: any) =>
        new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime()
      );

    return {
      entityId:       res.auditTrailLogs?.[0]?.entityId,
      entityType:     res.summary?.entity,
      currentStatus:  res.summary?.currentStatus,
      totalEvents:    res.summary?.totalEvents,
      firstEventTime: events[0]?.eventTime,
      lastEventTime:  events[events.length - 1]?.eventTime,
      events,
    };
  }

  private mapEvent(e: any): AuditTimelineEventDto {
    return {
      auditTrailId:       e.id,
      eventType:          e.eventType,
      eventTime:          e.performedAtUtc,
      severity:           this.resolveSeverity(e.eventType),
      displayTitle:       this.getTitle(e),
      displayDescription: e.description,
      payload:            e.dataJson,
    };
  }

  private resolveSeverity(eventType: string): string {
    const t = eventType?.toLowerCase() || '';
    if (t.includes('error'))   return 'Error';
    if (t.includes('warning')) return 'Warning';
    if (t.includes('created')) return 'Success';
    if (t.includes('closed'))  return 'Success';
    return 'Info';
  }

  private getTitle(e: any): string {
    if (!e.dataJson) return e.eventType;
    if (e.entityType === 'CaseEntity')     return `Case ${e.dataJson.caseNumber}`;
    if (e.entityType === 'SurveyorEntity') return `Surveyor ${e.dataJson.name}`;
    return e.eventType;
  }

  readonly filteredEvents = computed(() => {
    const events = this.result()?.events ?? [];
    return events.filter(event => {
      const typeMatch     = !this.selectedEventType || event.eventType === this.selectedEventType;
      const severityMatch = !this.selectedSeverity  || event.severity  === this.selectedSeverity;
      return typeMatch && severityMatch;
    });
  });

  // ── Severity classes ──────────────────────────────────────

  getSeverityClass(severity: string) {
    return {
      'bg-[var(--brand-soft)] text-brand': severity === 'Info',
      'bg-emerald-100 text-emerald-700':   severity === 'Success',
      'bg-amber-100 text-amber-700':       severity === 'Warning',
      'bg-red-100 text-red-700':           severity === 'Error',
    };
  }

  getDotClass(severity: string) {
    return {
      'bg-brand text-white':   severity === 'Info',
      'bg-success text-white': severity === 'Success',
      'bg-warning text-white': severity === 'Warning',
      'bg-danger text-white':  severity === 'Error',
    };
  }

  getCardClass(severity: string) {
    return {
      'bg-[var(--brand-soft)] border-[var(--line)]': severity === 'Info',
      'bg-[#e9f8f1] border-emerald-100':             severity === 'Success',
      'bg-[#fff6e6] border-amber-100':               severity === 'Warning',
      'bg-[#fdecec] border-red-100':                 severity === 'Error',
    };
  }

  // ── Lifecycle quality ──────────────────────────────────────

  private getLifecycleStatus(): 'healthy' | 'warning' | 'error' | 'empty' {
    const events = this.result()?.events ?? [];
    if (events.length === 0) return 'empty';
    if (events.some(e => e.severity.toLowerCase() === 'error'))   return 'error';
    if (events.some(e => e.severity.toLowerCase() === 'warning')) return 'warning';
    return 'healthy';
  }

  getLifecycleQualityLabel(): string {
    const map: Record<string, string> = {
      healthy: this.ls.instant('audit.healthyLifecycle'),
      warning: this.ls.instant('audit.warningObserved'),
      error:   this.ls.instant('audit.needsReview'),
      empty:   this.ls.instant('common.noData'),
    };
    return map[this.getLifecycleStatus()];
  }

  getLifecycleBadgeClass() {
    const status = this.getLifecycleStatus();
    return {
      'bg-[#e9f8f1] text-success': status === 'healthy',
      'bg-[#fff6e6] text-warning': status === 'warning',
      'bg-[#fdecec] text-danger':  status === 'error',
      'bg-bg text-muted':          status === 'empty',
    };
  }

  // ── Timeline helpers ───────────────────────────────────────

  getEventIcon(event: AuditTimelineEventDto): string {
    const t = event.eventType.toLowerCase();
    if (t.includes('created'))  return '🆕';
    if (t.includes('assigned')) return '👤';
    if (t.includes('closed'))   return '✅';
    return '📌';
  }

  showDateSeparator(index: number): boolean {
    const events = this.filteredEvents();
    if (index === 0) return true;
    const curr = new Date(events[index].eventTime).toDateString();
    const prev = new Date(events[index - 1].eventTime).toDateString();
    return curr !== prev;
  }

  getEventDate(event: AuditTimelineEventDto): string {
    return new Date(event.eventTime).toLocaleDateString(
      this.ls.isRtl ? 'ar-SA' : 'en-US',
      { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }
    );
  }

  getEvents() {
    this.auditService.getEvents().subscribe((res: any) => {
      this.eventTypes = res.map((v: any) => ({ name: v, value: v }));
    });
  }

  getDurationText(): string {
    const current = this.result();
    if (!current?.firstEventTime || !current?.lastEventTime) return '-';

    const start = new Date(current.firstEventTime).getTime();
    const end   = new Date(current.lastEventTime).getTime();

    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '-';

    const diffMinutes = Math.floor((end - start) / 60000);
    if (diffMinutes < 1)  return '< 1 min';
    if (diffMinutes < 60) return `${diffMinutes} min`;

    const hours   = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    if (hours < 24) return `${hours}h ${minutes}m`;

    const days           = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h ${minutes}m`;
  }
}

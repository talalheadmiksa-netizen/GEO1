import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { finalize, skip } from 'rxjs';
import { LanguageService } from '../../../../core';
import { LookupsService } from '../../../../data-access/services/lookups.service';
import { AppPageHeaderComponent } from '../../../../layout';
import { SidebarComponent } from '../../../../layout';
import {
  CaseStatusEnum,
  SurveyorStatusEnum,
  CaseTypeEnum,
  SurveyorTypeEnum,
} from '../../../../shared';
import { AuditTrailService } from '../../services/audit-trail.service';
import {
  EntityType,
  AuditTimelineResponseDto,
  DisplayEvent,
  AuditSummaryData,
  FilterValues,
  AuditTimelineEventDto,
} from '../../utils/audit.util';
import { AuditFilterComponent } from '../../components/audit-filter/audit-filter.component';
import { AuditSummaryComponent } from '../../components/audit-summary/audit-summary.component';
import { AuditTimelineComponent } from '../../components/audit-timeline/audit-timeline.component';

@Component({
  selector: 'app-audit-trail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    SidebarComponent,
    AppPageHeaderComponent,
    AuditFilterComponent,
    AuditSummaryComponent,
    AuditTimelineComponent,
  ],
  templateUrl: './audit-trail.component.html',
})
export class AuditTrailComponent implements OnInit {
  private auditService = inject(AuditTrailService);
  public ls = inject(LanguageService);
  private lookupService = inject(LookupsService);
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);

  // ── Static data ────────────────────────────────────────────
  readonly entityTypes = [
    { name: 'Surveyor', nameAr: 'معاين', id: 1 },
    { name: 'Case', nameAr: 'حادثة', id: 2 },
  ];

  public entityTypeEnum = EntityType;

  // ── Signals ────────────────────────────────────────────────
  loading = signal(false);
  loadingOptions = signal(false);
  errorMessage = signal('');
  eventTypes = signal<{ name: string; nameAr: string; value: string }[]>([]);
  entityTypesOptions = signal<{ id: string; name: string }[]>([]);

  result = signal<AuditTimelineResponseDto | undefined>(undefined);
  selectedEventType = signal('');
  visibleCount = signal(10);
  lang = signal(this.ls.lang$.value);

  private rawResponse: Record<string, unknown> | null = null;

  // ── Computed ───────────────────────────────────────────────

  readonly filteredEvents = computed(() => {
    const events = this.result()?.events ?? [];
    const type = this.selectedEventType();
    return events.filter((e) => !type || e.eventType === type);
  });

  readonly displayEvents = computed((): DisplayEvent[] => {
    this.lang();
    const paginated = this.filteredEvents().slice(0, this.visibleCount());
  return paginated.map((event, i) => {
  // Ensure the date string is treated as UTC
  const eventTimeUtc = event.eventTime.endsWith('Z') 
    ? event.eventTime 
    : event.eventTime + 'Z';
  
  const currentEventDate = new Date(eventTimeUtc);
  
  // Logic for the previous event date
  const prevEventTimeUtc = i > 0 
    ? (paginated[i - 1].eventTime.endsWith('Z') 
        ? paginated[i - 1].eventTime 
        : paginated[i - 1].eventTime + 'Z') 
    : null;
    
  const prevEventDate = prevEventTimeUtc ? new Date(prevEventTimeUtc) : null;

  return {
    ...event,
    showSeparator:
      i === 0 ||
      currentEventDate.toDateString() !== prevEventDate?.toDateString(),
    formattedDate: currentEventDate.toLocaleDateString(
      this.ls.isRtl ? 'ar-SA' : 'en-US',
      { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' },
    ),
  };
});
  });

  readonly summary = computed((): AuditSummaryData | null => {
    this.lang();
    const r = this.result();
    if (!r) return null;

    const et = r.entityType;
    const entityTypeLabel =
      et === 'SurveyorEntity'
        ? this.ls.instant('surveyors.surveyor')
        : et === 'CaseEntity'
          ? this.ls.instant('cases.case')
          : (et ?? '');

    const raw = r.currentStatus;
    let statusLabel = this.ls.instant('common.noData');
    if (raw) {
      if (et === 'CaseEntity') {
        const enumKey = isNaN(Number(raw)) ? raw : CaseStatusEnum[Number(raw)];
        const map: Partial<Record<keyof typeof CaseStatusEnum, string>> = {
          Registered: this.ls.instant('cases.statusRegistered'),
          Assigned: this.ls.instant('cases.statusAssigned'),
          Arrived: this.ls.instant('cases.statusArrived'),
          Closed: this.ls.instant('cases.statusClosed'),
          Rejected: this.ls.instant('cases.statusRejected'),
          Duplicate: this.ls.instant('cases.statusDuplicate'),
        };
        statusLabel = map[enumKey as keyof typeof CaseStatusEnum] ?? String(raw);
      } else if (et === 'SurveyorEntity') {
        const enumKey = isNaN(Number(raw)) ? raw : SurveyorStatusEnum[Number(raw)];
        const map: Partial<Record<keyof typeof SurveyorStatusEnum, string>> = {
          Active: this.ls.instant('surveyors.statusActive'),
          Inactive: this.ls.instant('surveyors.statusOffline'),
          OnBreak: this.ls.instant('surveyors.statusOnBreak'),
        };
        statusLabel = map[enumKey as keyof typeof SurveyorStatusEnum] ?? String(raw);
      } else {
        statusLabel = String(raw);
      }
    }

    const events = r.events ?? [];
    let lifecycleStatus: 'healthy' | 'warning' | 'error' | 'empty' = 'empty';
    if (events.length > 0) {
      if (events.some((e) => e.severity.toLowerCase() === 'error')) lifecycleStatus = 'error';
      else if (events.some((e) => e.severity.toLowerCase() === 'warning'))
        lifecycleStatus = 'warning';
      else lifecycleStatus = 'healthy';
    }

    const lifecycleBadgeClass = {
      'bg-[#e9f8f1] text-success': lifecycleStatus === 'healthy',
      'bg-[#fff6e6] text-warning': lifecycleStatus === 'warning',
      'bg-[#fdecec] text-danger': lifecycleStatus === 'error',
      'bg-bg text-muted': lifecycleStatus === 'empty',
    };

    const lifecycleLabels: Record<string, string> = {
      healthy: this.ls.instant('audit.healthyLifecycle'),
      warning: this.ls.instant('audit.warningObserved'),
      error: this.ls.instant('audit.needsReview'),
      empty: this.ls.instant('common.noData'),
    };

    let durationText = '-';
    if (r.firstEventTime && r.lastEventTime) {
      const start = new Date(r.firstEventTime).getTime();
      const end = new Date(r.lastEventTime).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        const diffMinutes = Math.floor((end - start) / 60000);
        if (diffMinutes < 1) durationText = '< 1 min';
        else if (diffMinutes < 60) durationText = `${diffMinutes} min`;
        else {
          const hours = Math.floor(diffMinutes / 60);
          const minutes = diffMinutes % 60;
          if (hours < 24) durationText = `${hours}h ${minutes}m`;
          else {
            const days = Math.floor(hours / 24);
            const remainingHours = hours % 24;
            durationText = `${days}d ${remainingHours}h ${minutes}m`;
          }
        }
      }
    }

    return {
      entityTypeLabel,
      statusLabel,
      lifecycleBadgeClass,
      lifecycleQualityLabel: lifecycleLabels[lifecycleStatus],
      durationText,
    };
  });

  // ── Lifecycle ──────────────────────────────────────────────
  ngOnInit(): void {
    this.getEvents();
    this.ls.translations$.pipe(skip(1), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.lang.set(this.ls.lang$.value);
      this.cdr.markForCheck();
      if (this.rawResponse) {
        this.result.set(this.mapResponse(this.rawResponse));
      }
    });
  }

  // ── Filter events (from child) ─────────────────────────────

  onFilterLoad(values: FilterValues): void {
    this.errorMessage.set('');

    if (!values.entityType) {
      this.errorMessage.set(this.ls.instant('audit.errorEntityType'));
      return;
    }
    if (!values.entityId.trim()) {
      this.errorMessage.set(this.ls.instant('audit.errorEntityId'));
      return;
    }

    this.loading.set(true);
    this.visibleCount.set(10);
    this.result.set(undefined);

    const fromIso = values.fromDate ? new Date(values.fromDate + 'T00:00:00').toISOString() : '';
    const toIso = values.toDate ? new Date(values.toDate + 'T23:59:59.999').toISOString() : '';

    this.auditService
      .getTimeline(values.entityType, values.entityId, fromIso, toIso, values.selectedEventType, '')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          const resMap = res as unknown as Record<string, unknown>;
          if (!resMap || !resMap['auditTrailLogs']) {
            this.errorMessage.set(this.ls.instant('audit.errorLoadingTimeline'));
            return;
          }
          this.rawResponse = resMap;
          this.result.set(this.mapResponse(resMap));
        },
        error: () => {
          this.errorMessage.set(this.ls.instant('audit.errorLoadingTimeline'));
        },
      });
  }

  onFilterReset(): void {
    this.errorMessage.set('');
    this.selectedEventType.set('');
    this.entityTypesOptions.set([]);
    this.visibleCount.set(10);
    this.rawResponse = null;
    this.result.set(undefined);
  }

  getEntityOptions(entityType: number): void {
    this.entityTypesOptions.set([]);
    if (entityType === this.entityTypeEnum.CaseEntity) {
      this.getCasesList();
    } else {
      this.getSurveyors();
    }
  }

  // ── Scroll pagination ──────────────────────────────────────

  onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) {
      const total = this.filteredEvents().length;
      if (this.visibleCount() < total) {
        this.visibleCount.update((n) => Math.min(n + 10, total));
      }
    }
  }

  // ── Response mapping ───────────────────────────────────────

  private mapResponse(res: Record<string, unknown>): AuditTimelineResponseDto {
    const logs = (res['auditTrailLogs'] as Record<string, unknown>[]) ?? [];
    const summary = res['summary'] as Record<string, unknown> | undefined;
    const events = logs
      .map((e) => this.mapEvent(e))
      .sort(
        (a: AuditTimelineEventDto, b: AuditTimelineEventDto) =>
          new Date(a.eventTime).getTime() - new Date(b.eventTime).getTime(),
      );

    return {
      entityId: String(logs[0]?.['entityId'] ?? ''),
      entityType: String(summary?.['entity'] ?? ''),
      currentStatus: String(summary?.['currentStatus'] ?? ''),
      totalEvents: (summary?.['totalEvents'] as number) ?? 0,
      firstEventTime: events[0]?.eventTime ?? '',
      lastEventTime: events[events.length - 1]?.eventTime ?? '',
      events,
    };
  }

  private mapEvent(e: Record<string, unknown>): AuditTimelineEventDto {
    const payload = (e['dataJson'] as Record<string, unknown> | null) ?? null;
    const eventType = String(e['eventType'] ?? '');
    const severity = this.resolveSeverity(eventType);

    const formattedPayloadEntries = payload
      ? Object.entries(payload)
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([key, value]) => ({
            label: this.formatKey(key),
            displayValue: this.formatPayloadValue(value, key, eventType),
          }))
      : [];

    return {
      auditTrailId: e['id'] as number,
      eventType,
      eventTime: String(e['performedAtUtc'] ?? ''),
      severity,
      displaySeverity: this.ls.instant(`audit.severity${severity}`),
      displayTitle: this.getTitle(e),
      displayDescription: this.getDescription(e),
      payload,
      dotClass: this.computeDotClass(severity),
      severityClass: this.computeSeverityClass(severity),
      formattedPayloadEntries,
    };
  }

  // ── Private helpers ────────────────────────────────────────

  private computeDotClass(severity: string): string {
    const map: Record<string, string> = {
      Info: 'bg-brand text-white',
      Success: 'bg-success text-white',
      Warning: 'bg-warning text-white',
      Error: 'bg-danger text-white',
    };
    return map[severity] ?? 'bg-brand text-white';
  }

  private computeSeverityClass(severity: string): string {
    const map: Record<string, string> = {
      Info: 'bg-[var(--brand-soft)] text-brand',
      Success: 'bg-emerald-100 text-emerald-700',
      Warning: 'bg-amber-100 text-amber-700',
      Error: 'bg-red-100 text-red-700',
    };
    return map[severity] ?? 'bg-[var(--brand-soft)] text-brand';
  }

  private getDescription(e: Record<string, unknown>): string {
    const template = this.ls.instant(`eventDescriptions.${String(e['eventType'] ?? '')}`);
    const dataJson = e['dataJson'] as Record<string, unknown> | null;
    const name =
      e['entityType'] === 'CaseEntity'
        ? String(dataJson?.['caseNumber'] ?? e['entityId'] ?? '')
        : String(dataJson?.['name'] ?? e['entityId'] ?? '');
    return template.replace('{name}', name);
  }

  private resolveSeverity(eventType: string): string {
    const t = eventType?.toLowerCase() || '';
    if (t.includes('error')) return 'Error';
    if (t.includes('warning')) return 'Warning';
    if (t.includes('created')) return 'Success';
    if (t.includes('closed')) return 'Success';
    return 'Info';
  }

  private getTitle(e: Record<string, unknown>): string {
    const dataJson = e['dataJson'] as Record<string, unknown> | null;
    if (!dataJson) return String(e['eventType'] ?? '');
    if (e['entityType'] === 'CaseEntity')
      return `${this.ls.instant('cases.case')} ${dataJson['caseNumber']}`;
    if (e['entityType'] === 'SurveyorEntity')
      return `${this.ls.instant('surveyors.surveyor')} ${dataJson['name']}`;
    return String(e['eventType'] ?? '');
  }

  private formatKey(key: string): string {
    const translated = this.ls.instant(`dataKeys.${key}`);
    if (translated !== `dataKeys.${key}`) return translated;
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase())
      .trim();
  }

  private isDateValue(value: unknown): boolean {
    return (
      typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}T/.test(value) &&
      !isNaN(new Date(value).getTime())
    );
  }

  private resolveEnumValue(key: string, value: number, eventType: string): string | null {
    const k = key.toLowerCase();
    const isCaseEvent = eventType?.toLowerCase().includes('case');

    if (k === 'status') {
      if (isCaseEvent) {
        const map: Record<number, string> = {
          [CaseStatusEnum.Registered]: this.ls.instant('cases.statusRegistered'),
          [CaseStatusEnum.Assigned]: this.ls.instant('cases.statusAssigned'),
          [CaseStatusEnum.Arrived]: this.ls.instant('cases.statusArrived'),
          [CaseStatusEnum.Closed]: this.ls.instant('cases.statusClosed'),
          [CaseStatusEnum.Rejected]: this.ls.instant('cases.statusRejected'),
          [CaseStatusEnum.Duplicate]: this.ls.instant('cases.statusDuplicate'),
        };
        return map[value] ?? null;
      } else {
        const map: Record<number, string> = {
          [SurveyorStatusEnum.Active]: this.ls.instant('surveyors.statusActive'),
          [SurveyorStatusEnum.Inactive]: this.ls.instant('surveyors.statusOffline'),
          [SurveyorStatusEnum.OnBreak]: this.ls.instant('surveyors.statusOnBreak'),
        };
        return map[value] ?? null;
      }
    }

    if (k === 'casetype') {
      const map: Record<number, string> = {
        [CaseTypeEnum.Normal]: this.ls.instant('cases.typeNormal'),
        [CaseTypeEnum.RMS]: this.ls.instant('cases.typeRMS'),
      };
      return map[value] ?? null;
    }

    if (k === 'vehicletype') {
      const map: Record<number, string> = {
        [SurveyorTypeEnum.Car]: this.ls.instant('surveyors.vehicleCar'),
        [SurveyorTypeEnum.Motorcycle]: this.ls.instant('surveyors.vehicleMotorcycle'),
      };
      return map[value] ?? null;
    }

    return null;
  }

  private formatPayloadValue(value: unknown, key = '', eventType = ''): string {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'boolean') return value ? '✓' : '✗';
    if (typeof value === 'number') {
      const resolved = this.resolveEnumValue(key, value, eventType);
      if (resolved) return resolved;
    }
    if (this.isDateValue(value)) {
      return new Date(value as string).toLocaleString(this.ls.isRtl ? 'ar-SA' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  getEvents(): void {
    this.auditService.getEvents().subscribe((res: unknown) => {
      this.eventTypes.set(
        (res as string[]).map((v: string) => ({
          name: this.eventTypeLabels[v]?.en ?? v,
          nameAr: this.eventTypeLabels[v]?.ar ?? v,
          value: v,
        })),
      );
    });
  }

  private getCasesList(): void {
    this.loadingOptions.set(true);
    this.lookupService
      .getCasesLookUp()
      .pipe(finalize(() => this.loadingOptions.set(false)))
      .subscribe({
        next: (result: { id: string; name: string }[]) => {
          this.entityTypesOptions.set(result);
        },
      });
  }

  private getSurveyors(): void {
    this.loadingOptions.set(true);
    this.lookupService
      .getSurveyorsLookUp()
      .pipe(finalize(() => this.loadingOptions.set(false)))
      .subscribe({
        next: (result: { id: string; name: string }[]) => {
          this.entityTypesOptions.set(result);
        },
      });
  }

  private readonly eventTypeLabels: Record<string, { en: string; ar: string }> = {
    SurveyorLocationUpdated: { en: 'Surveyor Location Updated', ar: 'تحديث موقع المعاين' },
    SurveyorStatusChanged: { en: 'Surveyor Status Changed', ar: 'تغيير حالة المعاين' },
    SurveyorCreated: { en: 'Surveyor Created', ar: 'إنشاء معاين' },
    SurveyorUpdated: { en: 'Surveyor Updated', ar: 'تحديث بيانات المعاين' },
    CaseCreated: { en: 'Case Created', ar: 'إنشاء حادثة' },
    CaseUpdated: { en: 'Case Updated', ar: 'تحديث الحادثة' },
    CaseAssigned: { en: 'Case Assigned', ar: 'تعيين الحادثة' },
    CaseReassigned: { en: 'Case Reassigned', ar: 'إعادة تعيين الحادثة' },
    CaseStatusChanged: { en: 'Case Status Changed', ar: 'تغيير حالة الحادثة' },
    CaseClosed: { en: 'Case Closed', ar: 'إغلاق الحادثة' },
    SurveyorArrivedAtCase: { en: 'Surveyor Arrived At Case', ar: 'وصول المعاين إلى الحادثة' },
  };
}

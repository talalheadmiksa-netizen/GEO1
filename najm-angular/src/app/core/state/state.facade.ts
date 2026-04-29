import { Injectable, NgZone, inject } from '@angular/core';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import {
  DashboardMetrics,
  FiltersModel,
  CaseItem,
  Surveyor,
  LatLongCoordinate,
} from '../../shared/models/domain.models';
import { LocalStorageService } from '../services/local-storage.service';
import { SignalRService } from '../services/signalr.service';
import {
  CaseEventMessage,
  RealtimeEnvelope,
  SurveyorEventMessage,
  SurveyorLocationMessage,
} from '../../shared/models/realtime.models';
import camelcaseKeys from 'camelcase-keys';
import { ApiService } from '..';

@Injectable({ providedIn: 'root' })
export class StateFacade {
  private readonly api = inject(ApiService);
  private readonly localStorage = inject(LocalStorageService);
  private readonly signalr = inject(SignalRService);
  private readonly ngZone = inject(NgZone);

  private readonly defaultFilters: FiltersModel = {
    cityId: 3,
    zoneId: 0,
    subzoneId: 0,
    caseType: 0,
  };

  readonly filters$ = new BehaviorSubject<FiltersModel>(
    this.localStorage.get('najm.filters', this.defaultFilters),
  );
  readonly metrics$ = new BehaviorSubject<DashboardMetrics>({
    totalSurveyors: 0,
    activeSurveyors: 0,
    onBreakSurveyors: 0,
    totalCases: 0,
    averageResponseTimeSeconds: 0,
    lastUpdatedUtc: new Date().toISOString(),
    assignedSurveyors: 0,
    offlineSurveyors: 0,
  });
  readonly cases$ = new BehaviorSubject<CaseItem[]>([]);
  readonly latLongCoordinate$ = new BehaviorSubject<LatLongCoordinate>({
    lat: 24.7136,
    long: 46.6753,
  });
  readonly surveyors$ = new BehaviorSubject<Surveyor[]>([]);

  readonly casesLoading$ = new BehaviorSubject<boolean>(true);
  readonly surveyorsLoading$ = new BehaviorSubject<boolean>(true);
  readonly metricsLoading$ = new BehaviorSubject<boolean>(true);

  private casesSearch = '';
  private surveyorsSearch = '';

  async initialize(): Promise<void> {
    this.casesLoading$.next(true);
    this.surveyorsLoading$.next(true);
    this.metricsLoading$.next(true);
    const [metrics, casesResult, surveyorsResult] = await Promise.all([
      firstValueFrom(this.api.getDashboard()),
      firstValueFrom(
        this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), withSilentCall: true }),
      ),
      firstValueFrom(
        this.api.getSurveyorsGet({
          ...this.toGeoParams(this.filters$.value),
          withSilentCall: true,
        }),
      ),
    ]);
    this.metrics$.next(metrics);
    this.metricsLoading$.next(false);
    this.cases$.next(casesResult ?? []);
    this.casesLoading$.next(false);
    this.surveyors$.next(surveyorsResult);
    this.surveyorsLoading$.next(false);
    await this.signalr.connect();
    this.signalr.messages$.subscribe((message) =>
      this.ngZone.run(() => this.applyRealtimeMessage(message)),
    );
  }

  async applyFilters(): Promise<void> {
    this.casesSearch = '';
    this.surveyorsSearch = '';
    const [casesResult, surveyorsResult] = await Promise.all([
      firstValueFrom(
        this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), withSilentCall: true }),
      ),
      firstValueFrom(
        this.api.getSurveyorsGet({
          ...this.toGeoParams(this.filters$.value),
          withSilentCall: true,
        }),
      ),
    ]);
    this.cases$.next(casesResult);
    this.surveyors$.next(surveyorsResult);
    this.casesLoading$.next(false);
    this.surveyorsLoading$.next(false);
  }

  async applyCasesFilter(search?: string): Promise<void> {
    this.casesSearch = search || '';
    const result = await firstValueFrom(
      this.api.getCasesGet({
        ...this.toCasesParams(this.filters$.value),
        caseNumber: this.casesSearch || undefined,
        withSilentCall: true,
      }),
    );
    this.cases$.next(result);
  }

  async applySurveyorsFilter(search?: string): Promise<void> {
    this.surveyorsSearch = search || '';
    const result = await firstValueFrom(
      this.api.getSurveyorsGet({
        ...this.toGeoParams(this.filters$.value),
        search: this.surveyorsSearch || undefined,
        withSilentCall: true,
      }),
    );
    this.surveyors$.next(result);
  }

  private toGeoParams(filters: FiltersModel) {
    return {
      cityId: filters.cityId || undefined,
      zoneId: filters.zoneId || undefined,
      subZoneId: filters.subzoneId || undefined,
    };
  }

  private toCasesParams(filters: FiltersModel) {
    return {
      ...this.toGeoParams(filters),
      caseType: filters.caseType || undefined,
    };
  }

  setFilters(partial: Partial<FiltersModel>): void {
    const current = this.filters$.value;
    const updated = { ...current, ...partial };
    this.filters$.next(updated);
    this.localStorage.set('najm.filters', updated);
  }

  getFilters(): FiltersModel {
    return this.filters$.value;
  }

  initDefaultFilters(): void {
    const defaultFilter = { ...this.defaultFilters };
    this.filters$.next(defaultFilter);
    this.localStorage.set('najm.filters', defaultFilter);
  }

  private applyRealtimeMessage(message: RealtimeEnvelope<unknown>): void {
    switch (message.MessageType) {
      case 'SurveyorLocation':
        this.applySurveyorLocation(message.Payload as SurveyorLocationMessage);
        break;
      case 'SurveyorEvent':
        this.applySurveyorEvent(message.Payload as SurveyorEventMessage);
        break;
      case 'CaseEvent': {
        const msg = message.Payload as CaseEventMessage;
        if (msg.CaseType > 0 && msg.Status > 0) this.applyCaseEvent(msg);
        break;
      }
      case 'DashboardMetrics': {
        const result = camelcaseKeys(message.Payload as Record<string, unknown>, { deep: true });
        this.metrics$.next(result as unknown as DashboardMetrics);
        break;
      }
    }
  }

  private applySurveyorLocation(msg: SurveyorLocationMessage): void {
    const updated = this.surveyors$.value.map((x) =>
      x.id === msg.SurveyorId
        ? {
            ...x,
            latitude: msg.Latitude,
            longitude: msg.Longitude,
            status: msg.Status,
            assignedCaseCount: msg.AssignedCaseCount,
            vehicleType: msg.VehicleType,
          }
        : x,
    );
    this.surveyors$.next(updated);
  }

  private applySurveyorEvent(msg: SurveyorEventMessage): void {
    const existing = this.surveyors$.value.find((x) => x.id === msg.SurveyorId);
    const updateStatus = msg.Status | msg.NewStatus;

    if (existing) {
      this.surveyors$.next(
        this.surveyors$.value.map((x) =>
          x.id === msg.SurveyorId
            ? {
                ...x,
                status: updateStatus,
                assignedCaseCount: msg.AssignedCaseCount,
                vehicleType: msg.VehicleType,
              }
            : x,
        ),
      );
      return;
    }

    const matchesFilters =
      (!this.filters$.value?.cityId || msg.CityId === this.filters$.value?.cityId) &&
      (!this.filters$.value?.zoneId || msg.ZoneId === this.filters$.value?.zoneId) &&
      (!this.filters$.value?.subzoneId || msg.SubzoneId === this.filters$.value?.subzoneId);

    if (!matchesFilters) return;

    const newSurveyor: Surveyor = {
      id: msg.SurveyorId,
      name: msg.SurveyorId,
      status: updateStatus,
      vehicleType: msg.VehicleType,
      latitude: msg.Latitude,
      longitude: msg.Longitude,
      assignedCaseCount: msg.AssignedCaseCount,
      cityId: msg.CityId,
      zoneId: msg.ZoneId,
      subzoneId: msg.SubzoneId,
    };
    this.surveyors$.next([...this.surveyors$.value, newSurveyor]);
  }

  private applyCaseEvent(msg: CaseEventMessage): void {
    const cases = this.cases$.value;
    const index = cases.findIndex((x) => x.id === msg.CaseId);

    if (index !== -1) {
      const updated = {
        ...cases[index],
        status: msg.Status,
        assignedSurveyorId: msg.AssignedSurveyorId,
        assignmentTimeUtc: msg.AssignmentTimeUtc,
        arrivalTimeUtc: msg.ArrivalTimeUtc,
        caseType: msg.CaseType,
      };
      const newCases = [...cases];
      newCases[index] = updated;
      this.cases$.next(newCases);
      return;
    }

    const matchesFilters =
      (!this.filters$.value?.cityId || msg.CityId === this.filters$.value?.cityId) &&
      (!this.filters$.value?.zoneId || msg.ZoneId === this.filters$.value?.zoneId) &&
      (!this.filters$.value?.subzoneId || msg.SubzoneId === this.filters$.value?.subzoneId) &&
      (!this.filters$.value?.caseType || msg.CaseType === this.filters$.value?.caseType);

    if (!matchesFilters) return;

    const newCase: CaseItem = {
      id: msg.CaseId,
      caseNumber: msg.CaseNumber,
      status: msg.Status,
      assignedSurveyorId: msg.AssignedSurveyorId,
      arrivalTimeUtc: msg.ArrivalTimeUtc,
      latitude: msg.Latitude,
      longitude: msg.Longitude,
      caseType: msg.CaseType,
      createdTimeUtc: msg.CreatedTimeUtc,
      registrationTimeUtc: msg.CreatedTimeUtc,
      assignedSurveyorName: msg.AssignedSurveyorId ?? '',
      cityId: msg.CityId,
      zoneId: msg.ZoneId,
      subzoneId: msg.SubzoneId,
    };
    this.cases$.next([...cases, newCase]);
  }

  public setSurveyors(surveyors: Surveyor[]) {
    this.surveyors$.next(surveyors);
  }

  public setCases(cases: CaseItem[]) {
    this.cases$.next(cases);
  }
}

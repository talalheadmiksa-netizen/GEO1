import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, combineLatest, firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { DashboardMetrics, FiltersModel, CaseItem, Surveyor, LatLongCoordinate } from '../models/domain.models';
import { LocalStorageService } from './local-storage.service';
import { SignalRService } from './signalr.service';
import { CaseEventMessage, DashboardMetricsMessage, RealtimeEnvelope, SurveyorEventMessage, SurveyorLocationMessage } from '../models/realtime.models';
import camelcaseKeys from 'camelcase-keys';

@Injectable({ providedIn: 'root' })
export class StateFacade {
  private readonly api = inject(ApiService);
  private readonly localStorage = inject(LocalStorageService);
  private readonly signalr = inject(SignalRService);

  private readonly defaultFilters: FiltersModel = {
    cityId: 3, zoneId: 0, subzoneId: 0, caseType: 1
  };

  readonly filters$ = new BehaviorSubject<FiltersModel>(this.localStorage.get('najm.filters', this.defaultFilters));
  readonly metrics$ = new BehaviorSubject<DashboardMetrics>({ totalSurveyors: 0, activeSurveyors: 0, onBreakSurveyors: 0, totalCases: 0, averageResponseTimeSeconds: 0, lastUpdatedUtc: new Date().toISOString() });
  readonly cases$ = new BehaviorSubject<CaseItem[]>([]);
  readonly latLongCoordinate$ = new BehaviorSubject<LatLongCoordinate>({ lat: 24.7136, long: 46.6753 });
  readonly surveyors$ = new BehaviorSubject<Surveyor[]>([]);
  async initialize(): Promise<void> {
    const [metrics, cases, surveyors] = await Promise.all([
      firstValueFrom(this.api.getDashboard()),
      firstValueFrom(this.api.getCases(this.toCasesParams(this.filters$.value))),
      firstValueFrom(this.api.getSurveyors(this.toGeoParams(this.filters$.value))),
    ]);
    this.metrics$.next(metrics);
    this.cases$.next(cases);
    this.surveyors$.next(surveyors);
    await this.signalr.connect();
    this.signalr.messages$.subscribe((message) => this.applyRealtimeMessage(message));
  }

  async applyFilters(): Promise<void> {
    const [cases, surveyors] = await Promise.all([
      firstValueFrom(this.api.getCases(this.toCasesParams(this.filters$.value))),
      firstValueFrom(this.api.getSurveyors(this.toGeoParams(this.filters$.value))),
    ]);
    this.cases$.next(cases);
    this.surveyors$.next(surveyors);
  }

  async applyCasesFilter(search?: string): Promise<void> {
    const cases = await firstValueFrom(
      this.api.getCases({ ...this.toCasesParams(this.filters$.value), search: search || undefined })
    );
    this.cases$.next(cases);
  }

  async applySurveyorsFilter(search?: string): Promise<void> {
    const surveyors = await firstValueFrom(
      this.api.getSurveyors({ ...this.toGeoParams(this.filters$.value), search: search || undefined })
    );
    this.surveyors$.next(surveyors);
  }

  private toGeoParams(filters: FiltersModel) {
    return {
      cityId: filters.cityId || undefined,
      zoneId: filters.zoneId || undefined,
      subZoneId: filters.subzoneId || undefined,
       caseType : filters.caseType || undefined,

    };
  }

  private toCasesParams(filters: FiltersModel) {
    return {
      ...this.toGeoParams(filters)
    };
  }

  // setFilters(filters: FiltersModel): void {
  //   this.filters$.next(filters);
  //   this.localStorage.set('najm.filters', filters);
  // }

  setFilters(partial: Partial<FiltersModel>): void {
    const current = this.filters$.value;

    const updated = {
      ...current,
      ...partial
    };

    this.filters$.next(updated);
    this.localStorage.set('najm.filters', updated);
  }

  getFilters(): FiltersModel {
    return this.filters$.value;
  }

  resetFilters(): void {
    const reset = { ...this.defaultFilters };
    this.filters$.next(reset);
    this.localStorage.set('najm.filters', reset);
  }
  private applyRealtimeMessage(message: RealtimeEnvelope<unknown>): void {
    switch (message.MessageType) {
      case 'SurveyorLocation':
        this.applySurveyorLocation(message.Payload as SurveyorLocationMessage);
        break;
      case 'SurveyorEvent':
        this.applySurveyorEvent(message.Payload as SurveyorEventMessage);
        break;
      case 'CaseEvent':
        this.applyCaseEvent(message.Payload as CaseEventMessage);
        break;
      case 'DashboardMetrics':
        const result = camelcaseKeys(<any>message.Payload, { deep: true });
        this.metrics$.next(result);
        break;
    }
  }

  private applySurveyorLocation(msg: SurveyorLocationMessage): void {
    const updated = this.surveyors$.value.map((x) => x.surveyorId === msg.SurveyorId ? ({ ...x, latitude: msg.Latitude, longitude: msg.Longitude, status: msg.Status, assignedCaseCount: msg.AssignedCaseCount, VehicleType: msg.VehicleType }) : x);
    this.surveyors$.next(updated);
  }

  private applySurveyorEvent(msg: SurveyorEventMessage): void {
    const updated = this.surveyors$.value.find((x) => x.surveyorId === msg.SurveyorId);
    let updateStatus = msg.Status | msg.NewStatus;
    if (updated) {

      this.surveyors$.next(this.surveyors$.value.map((x) => x.surveyorId === msg.SurveyorId ? ({ ...x, status: updateStatus, assignedCaseCount: msg.AssignedCaseCount, VehicleType: msg.VehicleType }) : x));
      return;
    }
    else {
      this.surveyors$.value.push({
        surveyorId: msg.SurveyorId,
        name: msg.SurveyorId,
        status: updateStatus,
        vehicleType: msg.VehicleType,
        latitude: msg.Latitude,
        longitude: msg.Longitude,
        assignedCaseCount: msg.AssignedCaseCount,
        cityId: msg.CityId,
        zoneId: msg.ZoneId,
        subzoneId: msg.SubzoneId,
      });
      this.surveyors$.next(this.surveyors$.value);
    }
  }

  private applyCaseEvent(msg: CaseEventMessage): void {
    const existing = this.cases$.value.find((x) => x.id === msg.CaseId);
    if (existing) {
      this.cases$.next(this.cases$.value.map((x) => x.id === msg.CaseId ? ({ ...x, status: msg.Status, assignedSurveyorId: msg.AssignedSurveyorId, assignmentTimeUtc: msg.AssignmentTimeUtc, arrivalTimeUtc: msg.ArrivalTimeUtc, latitude: msg.Latitude, longitude: msg.Longitude, caseType: msg.CaseType }) : x));
      return;
    }

    this.cases$.value.push({
      status: msg.Status,
      assignedSurveyorId: msg.AssignedSurveyorId,
      assignmentTimeUtc: msg.AssignmentTimeUtc,
      arrivalTimeUtc: msg.ArrivalTimeUtc,
      latitude: msg.Latitude,
      longitude: msg.Longitude,
      caseType: msg.CaseType,
      id: msg.CaseId,
      caseNumber: msg.CaseNumber,
      createdTimeUtc: msg.CreatedTimeUtc,
      cityId: msg.CityId,
      zoneId: msg.ZoneId,
      subzoneId: msg.SubzoneId,
    });
    this.cases$.next(this.cases$.value);
  }

  public setSurveyors(surveyors: Surveyor[]) {
    this.surveyors$.next(surveyors);
  }

  public setCases(cases: CaseItem[]) {
    this.cases$.next(cases);
  }
}

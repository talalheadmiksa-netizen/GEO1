import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, combineLatest, firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { DashboardMetrics, FiltersModel, CaseItem, Surveyor } from '../models/domain.models';
import { LocalStorageService } from './local-storage.service';
import { SignalRService } from './signalr.service';
import { CaseEventMessage, DashboardMetricsMessage, RealtimeEnvelope, SurveyorEventMessage, SurveyorLocationMessage } from '../models/realtime.models';

@Injectable({ providedIn: 'root' })
export class StateFacade {
  private readonly api = inject(ApiService);
  private readonly localStorage = inject(LocalStorageService);
  private readonly signalr = inject(SignalRService);

  private readonly defaultFilters: FiltersModel = {
    cityId: '3', zoneId: 'all', subzoneId: 'all', caseType: 'Normal'
  };

  readonly filters$ = new BehaviorSubject<FiltersModel>(this.localStorage.get('najm.filters', this.defaultFilters));
  readonly metrics$ = new BehaviorSubject<DashboardMetrics>({ totalSurveyors: 0, activeSurveyors: 0, onBreakSurveyors: 0, totalCases: 0, avgResponseTimeSeconds: 0, lastUpdatedUtc: new Date().toISOString() });
  readonly cases$ = new BehaviorSubject<CaseItem[]>([]);
  readonly surveyors$ = new BehaviorSubject<Surveyor[]>([]);
  surveyorsList: Surveyor[] = []
  CaseItemist: CaseItem[] = []
  async initialize(): Promise<void> {
    // const [metrics, cases, surveyors] = await Promise.all([
    //   firstValueFrom(this.api.getDashboard()),
    //   firstValueFrom(this.api.getCases()),
    //   firstValueFrom(this.api.getSurveyors())
    // ]);

    // this.metrics$.next(metrics);
    // this.cases$.next(cases);
    // this.surveyors$.next(surveyors);
    await this.signalr.connect();
    this.signalr.messages$.subscribe((message) => this.applyRealtimeMessage(message));
  }

  setFilters(filters: FiltersModel): void {
    this.filters$.next(filters);
    this.localStorage.set('najm.filters', filters);
  }

  private applyRealtimeMessage(message: RealtimeEnvelope<unknown>): void {
    debugger;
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
        this.metrics$.next(message.Payload as DashboardMetricsMessage);
        break;
    }
  }

  private applySurveyorLocation(msg: SurveyorLocationMessage): void {
    debugger;
    // const updated = this.surveyors$.value.map((x) => x.id === msg.SurveyorId ? ({ ...x, latitude: msg.Latitude, longitude: msg.Longitude, status: msg.Status, assignedCaseCount: msg.AssignedCaseCount, VehicleType: msg.VehicleType }) : x);
    let xupdated = {
      latitude: msg.Latitude,
      longitude: msg.Longitude,
      status: msg.Status,
      assignedCaseCount: msg.AssignedCaseCount,
      VehicleType: msg.VehicleType,
      id: msg.SurveyorId,
      name: "Test",
      cityId: " msg.c",
      zoneId: "msg.",
      subzoneId: "string"
    }
    this.surveyorsList.push(xupdated);
    this.surveyors$.next(this.surveyorsList);
  }

  private applySurveyorEvent(msg: SurveyorEventMessage): void {
    const updated = this.surveyors$.value.map((x) => x.id === msg.SurveyorId ? ({ ...x, status: msg.Status, assignedCaseCount: msg.AssignedCaseCount, VehicleType: msg.VehicleType }) : x);
    this.surveyors$.next(updated);
  }

  private applyCaseEvent(msg: CaseEventMessage): void {
    debugger;
    const existing = this.cases$.value.find((x) => x.id === msg.CaseId);
    if (existing) {
      this.cases$.next(this.cases$.value.map((x) => x.id === msg.CaseId ? ({ ...x, status: msg.Status, assignedSurveyorId: msg.AssignedSurveyorId, assignmentTimeUtc: msg.AssignmentTimeUtc, arrivalTimeUtc: msg.ArrivalTimeUtc, latitude: msg.Latitude, longitude: msg.Longitude, caseType: msg.CaseType }) : x));
      return;
    }
    else
      this.CaseItemist.push({ id: msg.CaseId, caseNumber: msg.CaseNumber, status: msg.Status, caseType: msg.CaseType, latitude: msg.Latitude, longitude: msg.Longitude, assignedSurveyorId: msg.AssignedSurveyorId ?? null, createdTimeUtc: new Date().toISOString(), assignmentTimeUtc: msg.AssignmentTimeUtc ?? null, arrivalTimeUtc: msg.ArrivalTimeUtc ?? null, cityId: '3', zoneId: 'all', subzoneId: 'all' }, ...this.cases$.value)
    this.cases$.next(this.CaseItemist);
  }
}

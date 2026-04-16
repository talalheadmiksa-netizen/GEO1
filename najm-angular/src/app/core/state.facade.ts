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
     debugger;
    this.signalr.messages$.subscribe((message) => this.applyRealtimeMessage(message));
  }

  setFilters(filters: FiltersModel): void {
    this.filters$.next(filters);
    this.localStorage.set('najm.filters', filters);
  }

  private applyRealtimeMessage(message: RealtimeEnvelope<unknown>): void {
    debugger;
    switch (message.messageType) {
      case 'SurveyorLocation':
        this.applySurveyorLocation(message.payload as SurveyorLocationMessage);
        break;
      case 'SurveyorEvent':
        this.applySurveyorEvent(message.payload as SurveyorEventMessage);
        break;
      case 'CaseEvent':
        this.applyCaseEvent(message.payload as CaseEventMessage);
        break;
      case 'DashboardMetrics':
        this.metrics$.next(message.payload as DashboardMetricsMessage);
        break;
    }
  }

  private applySurveyorLocation(msg: SurveyorLocationMessage): void {
    const updated = this.surveyors$.value.map((x) => x.id === msg.surveyorId ? ({ ...x, latitude: msg.latitude, longitude: msg.longitude, status: msg.status, assignedCaseCount: msg.assignedCaseCount, vehicleType: msg.vehicleType }) : x);
    this.surveyors$.next(updated);
  }

  private applySurveyorEvent(msg: SurveyorEventMessage): void {
    const updated = this.surveyors$.value.map((x) => x.id === msg.surveyorId ? ({ ...x, status: msg.status, assignedCaseCount: msg.assignedCaseCount, vehicleType: msg.vehicleType }) : x);
    this.surveyors$.next(updated);
  }

  private applyCaseEvent(msg: CaseEventMessage): void {
    const existing = this.cases$.value.find((x) => x.id === msg.caseId);
    if (existing) {
      this.cases$.next(this.cases$.value.map((x) => x.id === msg.caseId ? ({ ...x, status: msg.status, assignedSurveyorId: msg.assignedSurveyorId, assignmentTimeUtc: msg.assignmentTimeUtc, arrivalTimeUtc: msg.arrivalTimeUtc, latitude: msg.latitude, longitude: msg.longitude, caseType: msg.caseType }) : x));
      return;
    }
    this.cases$.next([{ id: msg.caseId, caseNumber: msg.caseNumber, status: msg.status, caseType: msg.caseType, latitude: msg.latitude, longitude: msg.longitude, assignedSurveyorId: msg.assignedSurveyorId ?? null, createdTimeUtc: new Date().toISOString(), assignmentTimeUtc: msg.assignmentTimeUtc ?? null, arrivalTimeUtc: msg.arrivalTimeUtc ?? null, cityId: '3', zoneId: 'all', subzoneId: 'all' }, ...this.cases$.value]);
  }
}

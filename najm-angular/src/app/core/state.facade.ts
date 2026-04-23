import { Injectable, NgZone, inject } from '@angular/core';
import { BehaviorSubject, combineLatest, firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { DashboardMetrics, FiltersModel, CaseItem, Surveyor, LatLongCoordinate, PagedResult } from '../models/domain.models';
import { LocalStorageService } from './local-storage.service';
import { SignalRService } from './signalr.service';
import { CaseEventMessage, DashboardMetricsMessage, RealtimeEnvelope, SurveyorEventMessage, SurveyorLocationMessage } from '../models/realtime.models';
import camelcaseKeys from 'camelcase-keys';

@Injectable({ providedIn: 'root' })
export class StateFacade {
  private readonly api = inject(ApiService);
  private readonly localStorage = inject(LocalStorageService);
  private readonly signalr = inject(SignalRService);
  private readonly ngZone = inject(NgZone);

  private readonly defaultFilters: FiltersModel = { cityId: 3, zoneId: 0, subzoneId: 0, caseType: 0, caseCurrentPage: 1, surveyorCurrentPage: 1, caseTotalPages: 1, surveyorotalPages: 1 };

  readonly filters$ = new BehaviorSubject<FiltersModel>(this.localStorage.get('najm.filters', this.defaultFilters));
  readonly metrics$ = new BehaviorSubject<DashboardMetrics>({ totalSurveyors: 0, activeSurveyors: 0, onBreakSurveyors: 0, totalCases: 0, averageResponseTimeSeconds: 0, lastUpdatedUtc: new Date().toISOString(), assignedSurveyors: 0, offlineSurveyors: 0 });
  readonly cases$ = new BehaviorSubject<CaseItem[]>([]);
  readonly latLongCoordinate$ = new BehaviorSubject<LatLongCoordinate>({ lat: 24.7136, long: 46.6753 });
  readonly surveyors$ = new BehaviorSubject<Surveyor[]>([]);
  readonly casesPagination$ = new BehaviorSubject({ currentPage: 1, totalPages: 1, totalCount: 0 });
  readonly surveyorsPagination$ = new BehaviorSubject({ currentPage: 1, totalPages: 1, totalCount: 0 });

  readonly casesLoading$ = new BehaviorSubject<boolean>(true);
  readonly surveyorsLoading$ = new BehaviorSubject<boolean>(true);
  readonly metricsLoading$ = new BehaviorSubject<boolean>(true);

  casesPageSize: number = 10;
  surveyorsPageSize: number = 10;

  readonly totalRenderSurveyors$ = new BehaviorSubject<number>(0);
  readonly totalRenderCases$ = new BehaviorSubject<number>(0);


  private casesSearch = '';
  private surveyorsSearch = '';

  async initialize(): Promise<void> {
    this.casesLoading$.next(true);
    this.surveyorsLoading$.next(true);
    this.metricsLoading$.next(true);
    const [metrics, casesResult, surveyorsResult] = await Promise.all([
      firstValueFrom(this.api.getDashboard()),
      firstValueFrom(this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), pageNumber: 1, pageSize: this.casesPageSize, withSilentCall: true })),
      firstValueFrom(this.api.getSurveyorsGet({ ...this.toGeoParams(this.filters$.value), pageNumber: 1, pageSize: this.surveyorsPageSize, withSilentCall: true })),
    ]);
    this.metrics$.next(metrics);
    this.metricsLoading$.next(false);
    this.applyPagedCases(casesResult, 1);
    this.casesLoading$.next(false);
    this.applyPagedSurveyors(surveyorsResult, 1);
    this.surveyorsLoading$.next(false);
    await this.signalr.connect();
    this.signalr.messages$.subscribe((message) =>
      this.ngZone.run(() => this.applyRealtimeMessage(message))
    );
  }

  async applyFilters(): Promise<void> {
    // this.casesLoading$.next(true);
    // this.surveyorsLoading$.next(true);
    this.casesSearch = '';
    this.surveyorsSearch = '';
    const [casesResult, surveyorsResult] = await Promise.all([
      firstValueFrom(this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), pageNumber: 1, pageSize: this.casesPageSize, withSilentCall: true })),
      firstValueFrom(this.api.getSurveyorsGet({ ...this.toGeoParams(this.filters$.value), pageNumber: 1, pageSize: this.surveyorsPageSize, withSilentCall: true })),
    ]);
    this.applyPagedCases(casesResult, 1);
    this.applyPagedSurveyors(surveyorsResult, 1);
    this.casesLoading$.next(false);
    this.surveyorsLoading$.next(false);
  }

  async applyCasesFilter(search?: string): Promise<void> {
    // this.casesLoading$.next(true);
    this.casesSearch = search || '';
    const result = await firstValueFrom(
      this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), caseNumber: this.casesSearch || undefined, pageNumber: 1, pageSize: this.casesPageSize, withSilentCall: true })
    );
    this.applyPagedCases(result, 1);
    // this.casesLoading$.next(false);
  }

  async applySurveyorsFilter(search?: string): Promise<void> {
    // this.surveyorsLoading$.next(true);
    this.surveyorsSearch = search || '';
    const result = await firstValueFrom(
      this.api.getSurveyorsGet({ ...this.toGeoParams(this.filters$.value), search: this.surveyorsSearch || undefined, pageNumber: 1, pageSize: this.surveyorsPageSize, withSilentCall: true })
    );
    this.applyPagedSurveyors(result, 1);
    // this.surveyorsLoading$.next(false);
  }

  async changeCasesPage(page: number): Promise<void> {
    // this.casesLoading$.next(true);
    const result = await firstValueFrom(
      this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), search: this.casesSearch || undefined, pageNumber: page, pageSize: this.casesPageSize, withSilentCall: true })
    );
    this.applyPagedCases(result, page);
    this.totalRenderCases$.next(0);
    // this.casesLoading$.next(false);
  }

  async changeCasesPageSize(pageSize: number): Promise<void> {
    this.casesPageSize = pageSize;
    const result = await firstValueFrom(
      this.api.getCasesGet({ ...this.toCasesParams(this.filters$.value), caseNumber: this.casesSearch || undefined, pageNumber: 1, pageSize: this.casesPageSize, withSilentCall: true })
    );
    this.applyPagedCases(result, 1);
    this.totalRenderCases$.next(0);
  }

  async changeSurveyorsPageSize(pageSize: number): Promise<void> {
    this.surveyorsPageSize = pageSize;
    const result = await firstValueFrom(
      this.api.getSurveyorsGet({ ...this.toGeoParams(this.filters$.value), search: this.surveyorsSearch || undefined, pageNumber: 1, pageSize: this.surveyorsPageSize, withSilentCall: true })
    );
    this.applyPagedSurveyors(result, 1);
    this.totalRenderSurveyors$.next(0);
  }

  async changeSurveyorsPage(page: number): Promise<void> {
    // this.surveyorsLoading$.next(true);
    const result = await firstValueFrom(
      this.api.getSurveyorsGet({ ...this.toGeoParams(this.filters$.value), search: this.surveyorsSearch || undefined, pageNumber: page, pageSize: this.surveyorsPageSize, withSilentCall: true })
    );
    this.applyPagedSurveyors(result, page);
    // this.surveyorsLoading$.next(false);
    this.totalRenderSurveyors$.next(0);
  }

  private applyPagedCases(result: PagedResult<CaseItem>, page: number): void {
    const r = result as any;
    const items: CaseItem[] = r.items ?? [];
    const total: number = r.totalCount ?? items.length;
    const totalPages = Math.ceil(total / this.casesPageSize) || 1;
    this.cases$.next(items);
    this.casesPagination$.next({ currentPage: page, totalPages, totalCount: total });
    this.setPaginatorFilters(this.casesPagination$.value?.currentPage, this.surveyorsPagination$.value?.currentPage, this.casesPagination$.value?.totalPages, this.surveyorsPagination$.value?.totalPages);
  }

  private applyPagedSurveyors(result: PagedResult<Surveyor>, page: number): void {
    const r = result as any;
    const items: Surveyor[] = r.items ?? [];
    const total: number = r.totalCount ?? items.length;
    const totalPages = Math.ceil(total / this.surveyorsPageSize) || 1;
    this.surveyors$.next(items);
    this.surveyorsPagination$.next({ currentPage: page, totalPages, totalCount: total });
    this.setPaginatorFilters(this.casesPagination$.value?.currentPage, this.surveyorsPagination$.value?.currentPage, this.casesPagination$.value?.totalPages, this.surveyorsPagination$.value?.totalPages);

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

  private shouldReload(totalCount: number, pageSize: number): boolean {
    return totalCount > pageSize;
  }



  setFilters(partial: Partial<FiltersModel>): void {
    const current = this.filters$.value;
    const updated = {
      ...current,
      ...partial
    };

    this.filters$.next(updated);
    this.localStorage.set('najm.filters', updated);
  }
  setPaginatorFilters(casePage?: number, surveryPage?: number, caseTotalPage?: number, surveryTotalPage?: number): void {
    const current = this.filters$.value;
    const updated = { ...current, };
    if (casePage) {
      updated.caseCurrentPage = casePage;
    }
    if (surveryPage) {
      updated.surveyorCurrentPage = surveryPage;
    }
    if (caseTotalPage) {
      updated.caseTotalPages = caseTotalPage;
    }
    if (surveryTotalPage) {
      updated.surveyorotalPages = surveryTotalPage;
    }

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
      case 'CaseEvent':
        let msg = message.Payload as CaseEventMessage
        if (msg.CaseType > 0 && msg.Status > 0)
          this.applyCaseEvent(msg);
        break;
      case 'DashboardMetrics':
        const result = camelcaseKeys(<any>message.Payload, { deep: true });
        this.metrics$.next(result);
        break;
    }
  }

  private applySurveyorLocation(msg: SurveyorLocationMessage): void {
    const updated = this.surveyors$.value.map((x) => x.id === msg.SurveyorId ? ({ ...x, latitude: msg.Latitude, longitude: msg.Longitude, status: msg.Status, assignedCaseCount: msg.AssignedCaseCount, vehicleType: msg.VehicleType }) : x);
    this.surveyors$.next(updated);
  }

  private async applySurveyorEvent(msg: SurveyorEventMessage): Promise<void> {
    var surveyors = this.surveyors$.value;
    const updated = this.surveyors$.value.find((x) => x.id === msg.SurveyorId);
    let updateStatus = msg.Status | msg.NewStatus;

    const matchesFilters =
      (!this.filters$.value?.cityId || msg.CityId === this.filters$.value?.cityId) &&
      (!this.filters$.value?.zoneId || msg.ZoneId === this.filters$.value?.zoneId) &&
      (!this.filters$.value?.subzoneId || msg.SubzoneId === this.filters$.value?.subzoneId);




    if (updated) {
      this.surveyors$.next(this.surveyors$.value.map((x) => x.id === msg.SurveyorId ? ({ ...x, status: updateStatus, assignedCaseCount: msg.AssignedCaseCount, VehicleType: msg.VehicleType }) : x));
      return;
    }
    else {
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
      this.totalRenderSurveyors$.next(this.totalRenderSurveyors$.value + 1);
      if (this.totalRenderSurveyors$.value > this.surveyorsPageSize) {
        await this.changeSurveyorsPage(this.filters$.value.surveyorCurrentPage);
        return;
      }
      if (this.surveyors$.value.length != this.surveyorsPageSize)
        this.surveyors$.next([...surveyors, newSurveyor]);
      else
        this.totalRenderSurveyors$.next(this.surveyors$.value.length);
    }
  }



  private async applyCaseEvent(msg: CaseEventMessage): Promise<void> {
    const cases = this.cases$.value;
    const index = cases.findIndex(x => x.id === msg.CaseId);
    const matchesFilters =
      (!this.filters$.value?.cityId || msg.CityId === this.filters$.value?.cityId) &&
      (!this.filters$.value?.zoneId || msg.ZoneId === this.filters$.value?.zoneId) &&
      (!this.filters$.value?.subzoneId || msg.SubzoneId === this.filters$.value?.subzoneId) &&
      (!this.filters$.value?.caseType || msg.CaseType === this.filters$.value?.caseType);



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
      this.cases$.next(newCases); // only changed reference
      return;
    }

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
      assignedSurveyorName: msg.AssignedSurveyorId ?? "",
      cityId: msg.CityId,
      zoneId: msg.ZoneId,
      subzoneId: msg.SubzoneId,
    };

    this.totalRenderCases$.next(this.totalRenderCases$.value + 1);
    if (this.totalRenderCases$.value > this.casesPageSize) {
      await this.changeCasesPage(this.filters$.value.caseCurrentPage);
      this.totalRenderCases$.next(0);
      return;
    }
    if (this.cases$.value.length != this.casesPageSize)
      this.cases$.next([...cases, newCase]);
    else
      this.totalRenderCases$.next(this.cases$.value.length);
  }

  public setSurveyors(surveyors: Surveyor[]) {
    this.surveyors$.next(surveyors);
  }

  public setCases(cases: CaseItem[]) {
    this.cases$.next(cases);
  }
}

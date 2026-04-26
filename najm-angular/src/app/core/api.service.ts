import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppConfigService } from './app-config.service';

import {
  AssignCase,
  CaseItem,
  DashboardMetrics,
  GeoFilterLookup,
  PagedResult,
  Surveyor
} from '../models/domain.models';
import { SILENT_REQUEST } from './contextToken';
import { AvailableSurveyor } from '../features/surveyors/models/available-surveyor.mode';

export interface GeoFilterPayload {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  search?: string;
  caseNumber?: string;
  pageNumber?: number;
  pageSize?: number;
  withSilentCall?: boolean;
}

export interface CaseFilterPayload extends GeoFilterPayload {
  caseType?: string | number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {

  private readonly http = inject(HttpClient);
  private readonly configService = inject(AppConfigService);

  // 🔥 base url helper (config already loaded at app start)
  private get baseUrl(): string {
    return this.configService.apiBaseUrl;
  }

  // -------------------------
  // helpers
  // -------------------------
  private cleanPayload(payload: Record<string, any>): Record<string, any> {
    return Object.fromEntries(
      Object.entries(payload).filter(
        ([_, v]) => v != null && v !== '' && v !== 0
      )
    );
  }

  private url(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  // -------------------------
  // GET APIs
  // -------------------------
  getDashboard(): Observable<DashboardMetrics> {
    return this.http.get<DashboardMetrics>(
      this.url('/dashboard/metrics')
    );
  }

  getLookups(): Observable<GeoFilterLookup> {
    return this.http.get<GeoFilterLookup>(
      this.url('/lookups/geography')
    );
  }

  getAvailableSurveyors(caseId: string): Observable<AvailableSurveyor[]> {
    return this.http.get<AvailableSurveyor[]>(
      this.url(`/surveyors/GetAvailableSurveyors/${caseId}`)
    );
  }

  GetCasesBySurveyorId(id: string): Observable<CaseItem[]> {
    return this.http.get<CaseItem[]>(
      this.url(`/cases/GetCasesBySurveyorId/${id}`)
    );
  }

  GetSurveyorDetails(id: string): Observable<Surveyor> {
    return this.http.get<Surveyor>(
      this.url(`/surveyors/details/${id}`)
    );
  }

  // -------------------------
  // POST APIs
  // -------------------------
  getCases(filters: CaseFilterPayload = {}): Observable<PagedResult<CaseItem>> {
    if (filters.withSilentCall) {
      return this.http.post<PagedResult<CaseItem>>(this.url('/cases/GetPagination'), this.cleanPayload(filters), { context: new HttpContext().set(SILENT_REQUEST, true) });
    }
    else {
      return this.http.post<PagedResult<CaseItem>>(this.url('/cases/GetPagination'), this.cleanPayload(filters));
    }

  }
  getCaseById(caseId: string): Observable<CaseItem> {
    return this.http.get<CaseItem>(
      this.url(`/cases/Details/${caseId}`)
    );
  }


  getSurveyors(filters: GeoFilterPayload = {}): Observable<PagedResult<Surveyor>> {

    if (filters.withSilentCall) {
      return this.http.post<PagedResult<Surveyor>>(this.url('/surveyors/GetPagination'), this.cleanPayload(filters), { context: new HttpContext().set(SILENT_REQUEST, true) });
    }
    else {
      return this.http.post<PagedResult<Surveyor>>(this.url('/surveyors/GetPagination'), this.cleanPayload(filters));
    }
  }

  getCasesGet(filters: CaseFilterPayload = {}): Observable<CaseItem[]> {
    const { withSilentCall, pageNumber, pageSize, ...rest } = filters;
    const payload = this.cleanPayload(rest);
    if (withSilentCall) {
      return this.http.post<CaseItem[]>(this.url('/cases/Get'), payload, { context: new HttpContext().set(SILENT_REQUEST, true) });
    }
    return this.http.post<CaseItem[]>(this.url('/cases/Get'), payload);
  }

  getSurveyorsGet(filters: GeoFilterPayload = {}): Observable<Surveyor[]> {
    const { withSilentCall, pageNumber, pageSize, ...rest } = filters;
    const payload = this.cleanPayload(rest);
    if (withSilentCall) {
      return this.http.post<Surveyor[]>(this.url('/surveyors/Get'), payload, { context: new HttpContext().set(SILENT_REQUEST, true) });
    }
    return this.http.post<Surveyor[]>(this.url('/surveyors/Get'), payload);
  }

  createCase(payload: Partial<CaseItem>): Observable<unknown> {
    return this.http.post(
      this.url('/cases/create'),
      payload
    );
  }

  assignCase(payload: Partial<AssignCase>): Observable<unknown> {
    return this.http.post(
      this.url('/cases/reassign'),
      payload
    );
  }

  createSurveyor(payload: Partial<Surveyor>): Observable<unknown> {
    return this.http.post(
      this.url('/surveyors/create'),
      payload
    );
  }

  updateCase(id: string, payload: Partial<CaseItem>): Observable<unknown> {
    return this.http.put(this.url(`/cases/update/${id}`), payload);
  }

  updateSurveyor(id: string, payload: Partial<Surveyor>): Observable<unknown> {
    return this.http.put(this.url(`/surveyors/update/${id}`), payload);
  }
}
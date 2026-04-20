import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';
import { AppConfigService } from './app-config.service';
import { AssignCase, CaseItem, DashboardMetrics, FiltersModel, GeoFilterLookup, PagedResult, Surveyor } from '../models/domain.models';

export interface GeoFilterPayload {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  search?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface CaseFilterPayload extends GeoFilterPayload {
  caseType?: string | number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly configService = inject(AppConfigService);

  private endpoint<T>(path: string): Observable<T> {
    return from(this.configService.load()).pipe(
      switchMap((cfg) => this.http.get<T>(`${cfg.apiBaseUrl}${path}`))
    );
  }
  private postEndpoint<T>(path: string, body: any = null): Observable<T> {
    return from(this.configService.load()).pipe(
      switchMap((cfg) => this.http.post<T>(`${cfg.apiBaseUrl}${path}`, body))
    );
  }

  private cleanPayload(payload: Record<string, any>): Record<string, any> {
    return Object.fromEntries(
      Object.entries(payload).filter(([_, v]) => v != null && v !== '' && v !== 0)
    );
  }

  getDashboard(): Observable<DashboardMetrics> {
    return this.endpoint<DashboardMetrics>('/dashboard/metrics');
  }

  getLookups(): Observable<GeoFilterLookup> {
    return this.endpoint<GeoFilterLookup>('/lookups/geography');
  }

  getCases(filters: CaseFilterPayload = {}): Observable<PagedResult<CaseItem>> {
    return this.postEndpoint<PagedResult<CaseItem>>('/cases/GetPagination', this.cleanPayload(filters));
  }

  getAvailableSurveyors(caseId: string): Observable<Surveyor[]> {
    return this.endpoint<Surveyor[]>('/surveyors/GetAvailableSurveyors/' + caseId);
  }

  GetCasesBySurveyorId(id: string): Observable<CaseItem[]> {
    return this.endpoint<CaseItem[]>('/surveyors/GetCasesBySurveyorId/' + id);
  }

  getSurveyors(filters: GeoFilterPayload = {}): Observable<PagedResult<Surveyor>> {
    return this.postEndpoint<PagedResult<Surveyor>>('/surveyors/GetPagination', this.cleanPayload(filters));
  }

  createCase(payload: Partial<CaseItem>): Observable<unknown> {
    return from(this.configService.load()).pipe(
      switchMap((cfg) => this.http.post(`${cfg.apiBaseUrl}/cases`, payload))
    );
  }

   assignCase(payload: Partial<AssignCase>): Observable<unknown> {
    return from(this.configService.load()).pipe(
      switchMap((cfg) => this.http.post(`${cfg.apiBaseUrl}/cases/reassign `, payload))
    );
  }

  createSurveyor(payload: Partial<Surveyor>): Observable<unknown> {
    return from(this.configService.load()).pipe(
      switchMap((cfg) => this.http.post(`${cfg.apiBaseUrl}/surveyors`, payload))
    );
  }
}

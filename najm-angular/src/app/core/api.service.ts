import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';
import { AppConfigService } from './app-config.service';
import { AssignCase, CaseItem, DashboardMetrics, FiltersModel, GeoFilterLookup, Surveyor } from '../models/domain.models';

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
  getDashboard(): Observable<DashboardMetrics> {
    return this.endpoint<DashboardMetrics>('/dashboard/metrics');
  }

  getLookups(): Observable<GeoFilterLookup> {
    return this.endpoint<GeoFilterLookup>('/lookups/geography');
  }

  getCases(): Observable<CaseItem[]> {
    return this.endpoint<CaseItem[]>('/cases/GetAll');
  }

  getAvailableSurveyors(caseId: string): Observable<Surveyor[]> {
    return this.endpoint<Surveyor[]>('/surveyors/GetAvailableSurveyors/' + caseId);
  }

  GetCasesBySurveyorId(id: string): Observable<CaseItem[]> {
    return this.endpoint<CaseItem[]>('/surveyors/GetCasesBySurveyorId/' + id);
  }

  getSurveyors(): Observable<Surveyor[]> {
    return this.endpoint<Surveyor[]>('/surveyors/GetAll');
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

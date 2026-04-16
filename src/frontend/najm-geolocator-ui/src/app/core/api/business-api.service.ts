import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { DashboardMetricsDto, MapStateDto } from './api.models';

@Injectable({ providedIn: 'root' })
export class BusinessApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.businessApiBaseUrl;

  getDashboardMetrics() {
    return this.http.get<DashboardMetricsDto>(`${this.base}/api/dashboard/metrics`);
  }

  getMapState(filter: { cityId?: number | null; zoneId?: number | null; subzoneId?: number | null; caseType?: string | null; }) {
    let params = new HttpParams();
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') params = params.set(key, String(value));
    });
    return this.http.get<MapStateDto>(`${this.base}/api/map`, { params });
  }

  createCase(payload: unknown) {
    return this.http.post(`${this.base}/api/cases`, payload);
  }

  createSurveyor(payload: unknown) {
    return this.http.post(`${this.base}/api/surveyors`, payload);
  }

  reassignCase(payload: unknown) {
    return this.http.post(`${this.base}/api/cases/reassign`, payload);
  }
}

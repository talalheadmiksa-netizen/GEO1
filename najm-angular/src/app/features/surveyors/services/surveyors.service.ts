import { inject, Injectable } from '@angular/core';
import { HttpRequestService } from '../../../core/services/http-request.service';
import { Observable } from 'rxjs/internal/Observable';
import { PagedResult, Surveyor } from '../../../models/domain.models';
import { AvailableSurveyor } from '../models/available-surveyor.mode';
import { SurveyorCases } from '../../cases/models/surveyoe-cases.model';

export interface GetSurveyorsParams {

  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  search?: string;
}

export interface GetSurveyorsPaginatedParams {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  status?: number;
  vehicleType?: number;
  search?: string;
  pageNumber?: number;
  pageSize?: number;
}

@Injectable({
  providedIn: 'root'
})
export class SurveyorsService {

  private http: HttpRequestService = inject(HttpRequestService)

  getSurveyors(params: GetSurveyorsParams): Observable<any> {
    return this.http.post<any>('/surveyors/Get', this.cleanParams(params));
  }

  private cleanParams(params: GetSurveyorsParams): any {
    return Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v != null && v !== '')
    );
  }

  getAvailableSurveyors(caseId: string): Observable<AvailableSurveyor[]> {
    return this.http.get<AvailableSurveyor[]>(
      `/surveyors/GetAvailableSurveyors/${caseId}`
    );
  }

  getSurveyorsPaginated(params: GetSurveyorsPaginatedParams): Observable<PagedResult<Surveyor>> {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v != null && v !== '')
    );
    return this.http.post<PagedResult<Surveyor>>('/surveyors/GetPagination', cleaned);
  }
}

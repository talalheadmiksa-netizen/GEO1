import { inject, Injectable } from '@angular/core';
import { HttpRequestService } from '../../../core/services/http-request.service';
import { Observable } from 'rxjs/internal/Observable';
import { HttpParams } from '@angular/common/http';

export interface GetSurveyorsParams {
  page: number;
  pageSize: number;
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
    search?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SurveyorsService {

   private http:HttpRequestService = inject(HttpRequestService)

getSurveyors(params: GetSurveyorsParams): Observable<any> {
  return this.http.post<any>('/surveyors/GetPagination', this.cleanParams(params));
}

private cleanParams(params: GetSurveyorsParams): any {
  return Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v != null && v !== '')
  );
}
 
}

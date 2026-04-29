import { inject, Injectable } from '@angular/core';
import { HttpRequestService } from '../../../core/services/http-request.service';
import { Observable } from 'rxjs/internal/Observable';
import { map } from 'rxjs';
import { CaseItem, LocationOption, City, PagedResult } from '../../../shared/models/domain.models';

export interface GetCasesParams {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  caseType?: string | number;
  caseNumber?: string;
}

export interface GetCasesPaginatedParams {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  caseType?: number;
  status?: number;
  search?: string;
  pageNumber?: number;
  pageSize?: number;
}

@Injectable({
  providedIn: 'root'
})
export class CasesService {

  private http: HttpRequestService = inject(HttpRequestService);

  getCases(params: GetCasesParams): Observable<any> {
    return this.http.post<any>('/cases/Get', this.cleanParams(params));
  }

  private cleanParams(params: GetCasesParams): any {
    return Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v != null && v !== '')
    );
  }

  
  createCase(payload: Partial<CaseItem>): Observable<unknown> {
    return this.http.post(
     '/cases/create',
      payload
    );
  }

    updateCase(payload: Partial<CaseItem>): Observable<unknown> {
    return this.http.put(`/cases/update`, payload);
  }


  assignCase(payload:{caseId:string , surveyorId:number}){
    return this.http.post<any>('/cases/assign', payload);
  }


  getCasesType(): Observable<LocationOption[]> {
    return this.http.get<LocationOption[]>('/cases/GetCaseTypesLookups')
  }

  getCasesPaginated(params: GetCasesPaginatedParams): Observable<PagedResult<CaseItem>> {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v != null && v !== '')
    );
    return this.http.post<PagedResult<CaseItem>>('/cases/GetPagination', cleaned);
  }


    GetCasesBySurveyorId(id: string): Observable<CaseItem[]> {
    return this.http.get<CaseItem[]>(
    (`/cases/GetCasesBySurveyorId/${id}`)
    );
  }
}

import { inject, Injectable } from '@angular/core';
import { HttpRequestService } from '../../../core/services/http-request.service';
import { Observable } from 'rxjs/internal/Observable';
import { map } from 'rxjs';
import { LocationOption, City } from '../../../models/domain.models';

export interface GetCasesParams {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  caseType?: string | number;
  caseNumber?: string;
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

  assignCase(payload:{caseId:string , surveyorId:any}){
    return this.http.post<any>('/cases/Assign', payload);
  }

  reAssignCase(payload:{caseId:string , surveyorId:number}){
    return this.http.post<any>('/cases/Reassign', payload);
  }

 

  getCasesType(): Observable<LocationOption[]> {
    return this.http.get<LocationOption[]>('/cases/GetCaseTypesLookups')
  }
}

import { inject, Injectable } from '@angular/core';
import { HttpRequestService } from '../../../core/services/http-request.service';
import { Observable } from 'rxjs/internal/Observable';
import { AvailableSurveyor } from '../models/available-surveyor.mode';
import { SurveyorCases } from '../../cases/models/surveyoe-cases.model';

export interface GetSurveyorsParams {
 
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

getCasesBySurveyorId(surveyorId: string): Observable<SurveyorCases[]> {
  return this.http.get<SurveyorCases[]>(
    `surveyors/GetCasesBySurveyorId/${surveyorId}`
  );
}

}

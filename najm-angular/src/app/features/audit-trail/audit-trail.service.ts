import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuditTimelineResponseDto } from './audit-trail.models';
import { HttpRequestService } from '../../core/services/http-request.service';

@Injectable({
  providedIn: 'root'
})
export class AuditTrailService {
  private readonly baseUrl = '/api/audit-trail';
  private httpRequestServices = inject(HttpRequestService)

  constructor(private readonly http: HttpClient) {}

getTimeline(
  entityType: string,
  entityId: string,
  fromDate?: string,
  toDate?: string,
  eventType?: string,
  severity?: string
): Observable<AuditTimelineResponseDto> {

  const body: any = {
    entityType,
    entityId,
    fromDate,
    toDate,
    eventType,
    severity
  };

  // remove undefined fields (clean payload)
  Object.keys(body).forEach(key => {
    if (body[key] === undefined || body[key] === null || body[key] === '') {
      delete body[key];
    }
  });

  return this.httpRequestServices.post<AuditTimelineResponseDto>(
    `auditTrail/Details`,
    body
  );
}


  public getEventType(){
return this.httpRequestServices.get('GetAllEventTypesLookup')
  }


  public getEvents(){
    
    return this.httpRequestServices.get('auditTrail/api/GetAllEventTypesLookup')

  }
}

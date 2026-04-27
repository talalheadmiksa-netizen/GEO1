import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuditTimelineResponseDto } from './audit-trail.models';
import { HttpRequestService } from '../../core/services/http-request.service';
import { EntityType, TimelineDataMap } from './audit.util';
import { AuditTrailResponse } from './audit-trails.model';

@Injectable({
  providedIn: 'root'
})
export class AuditTrailService {
  private readonly baseUrl = '/api/audit-trail';
  private httpRequestServices = inject(HttpRequestService)

  constructor(private readonly http: HttpClient) {}

getTimeline<T extends EntityType>(
  entityType: T,
  entityId: string,
  fromDate?: string,
  toDate?: string,
  eventType?: string,
  severity?: string
): Observable<AuditTrailResponse<TimelineDataMap[T]>> {

  const body: any = {
    entityType,
    entityId,
    fromDate,
    toDate,
    eventType,
    severity
  };

  // clean payload
  Object.keys(body).forEach(key => {
    if (body[key] === undefined || body[key] === null || body[key] === '') {
      delete body[key];
    }
  });

  return this.httpRequestServices.post<
    AuditTrailResponse<TimelineDataMap[T]>
  >(`/auditTrail/Details`, body);
}

  public getEvents(){
    
    return this.httpRequestServices.get('/auditTrail/api/GetAllEventTypesLookup')

  }
}

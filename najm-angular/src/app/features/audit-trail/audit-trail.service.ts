import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuditTimelineResponseDto } from './audit-trail.models';

@Injectable({
  providedIn: 'root'
})
export class AuditTrailService {
  private readonly baseUrl = '/api/audit-trail';

  constructor(private readonly http: HttpClient) {}

  getTimeline(
    entityType: string,
    entityId: string,
    fromDate?: string,
    toDate?: string,
    eventType?: string,
    severity?: string
  ): Observable<AuditTimelineResponseDto> {
    let params = new HttpParams()
      .set('entityType', entityType)
      .set('entityId', entityId);

    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    if (eventType) params = params.set('eventType', eventType);
    if (severity) params = params.set('severity', severity);

    return this.http.get<AuditTimelineResponseDto>(
      `${this.baseUrl}/timeline`,
      { params }
    );
  }
}

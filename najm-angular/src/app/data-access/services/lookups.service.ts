import { inject, Injectable } from '@angular/core';
import { HttpRequestService } from '../../core/services/http-request.service';

@Injectable({
  providedIn: 'root',
})
export class LookupsService {
  private httpRequestService: HttpRequestService = inject(HttpRequestService);

  getCasesLookUp() {
    return this.httpRequestService.get<{ id: string; name: string }[]>(
      '/auditTrail/GetAllCasesLookup',
    );
  }

  getSurveyorsLookUp() {
    return this.httpRequestService.get<{ id: string; name: string }[]>(
      '/auditTrail/GetAllSurveyorsLookup',
    );
  }
}

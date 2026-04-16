import { Injectable } from '@angular/core';

export interface FilterState {
  cityId?: number | null;
  zoneId?: number | null;
  subzoneId?: number | null;
  caseType?: string | null;
}

@Injectable({ providedIn: 'root' })
export class FilterStorageService {
  private readonly key = 'najm-geolocator-filter-state';

  save(filter: FilterState) {
    localStorage.setItem(this.key, JSON.stringify(filter));
  }

  load(): FilterState {
    const raw = localStorage.getItem(this.key);
    return raw ? JSON.parse(raw) : { cityId: 3, zoneId: null, subzoneId: null, caseType: 'Normal' };
  }
}

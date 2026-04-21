import { inject, Injectable } from '@angular/core';
import { CaseTypeEnum, City, LocationOption, Subzone, Zone } from '../../models/domain.models';
import { HttpRequestService } from '../../core/services/http-request.service';
import { map, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class GeoService {

  private http: HttpRequestService = inject(HttpRequestService)

  getCities(): Observable<LocationOption[]> {
    return this.http.get<City[]>('/location/cities').pipe(
      map(cities =>
        cities.map(city => ({
          id: city.id,
          name: city.englishName,
          latitude: city.latitude,
          longitude: city.longitude
        }))
      )
    );
  }
  getCaseTypes(): LocationOption[] {
    let types: LocationOption[] = [];
     types.push({
      id: CaseTypeEnum.All,
      name: 'All',
      latitude: 0,
      longitude: 0
    });
    types.push({
      id: CaseTypeEnum.Normal,
      name: 'Normal',
      latitude: 0,
      longitude: 0
    });
    types.push({
      id: CaseTypeEnum.RMS,
      name: 'RMS',
      latitude: 0,
      longitude: 0
    });
    return types;

  }
  getZones(cityId: number): Observable<LocationOption[]> {
    return this.http.get<Zone[]>(`/location/zones/${cityId}`).pipe(
      map(zones =>
        zones.map(zone => ({
          id: zone.id,
          name: zone.englishName,
          latitude: zone.latitude,
          longitude: zone.longitude
        }))
      )
    );
  }

  getSubzones(zoneId: number): Observable<LocationOption[]> {
    return this.http.get<Subzone[]>(`/location/subzones/${zoneId}`).pipe(
      map(subzones =>
        subzones.map(subzone => ({
          id: subzone.id,
          name: subzone.englishName,
          latitude: subzone.latitude,
          longitude: subzone.longitude
        }))
      )
    );
  }
}

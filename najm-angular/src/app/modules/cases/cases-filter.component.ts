import { Component, EventEmitter, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LocationOption } from '../../models/domain.models';
import { GeoService } from '../../data-access/services/geo.service';
import { CasesService } from '../../features/cases/services/cases.service';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';

export interface CasesListFilter {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  caseType?: number;
  status?: number;
}

@Component({
  selector: 'app-cases-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent],
  template: `
    <section class="bg-[#F3F3F3] rounded-2xl border border-gray-100 shadow-sm p-5">
      <div class="grid gap-3 items-end" style="grid-template-columns: repeat(5, minmax(0,1fr)) auto">

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">City</span>
          <app-custom-select
            [(ngModel)]="selectedCity"
            (ngModelChange)="onCityChange($event)"
            [options]="cities"
            labelKey="name"
            placeholder="Please select">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">Zone</span>
          <app-custom-select
            [(ngModel)]="selectedZone"
            (ngModelChange)="onZoneChange($event)"
            [options]="zones"
            labelKey="name"
            placeholder="All zones">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">Subzone</span>
          <app-custom-select
            [(ngModel)]="selectedSubzone"
            (ngModelChange)="onSubzoneChange($event)"
            [options]="subzones"
            labelKey="name"
            placeholder="All subzones">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">Case Type</span>
          <app-custom-select
            [(ngModel)]="filter.caseType"
            (ngModelChange)="emit()"
            [options]="caseTypes"
            labelKey="name"
            valueKey="id"
            placeholder="All types">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">Status</span>
          <app-custom-select
            [(ngModel)]="filter.status"
            (ngModelChange)="emit()"
            [options]="caseStatuses"
            labelKey="name"
            valueKey="id"
            placeholder="All statuses">
          </app-custom-select>
        </label>

        <button type="button" (click)="reset()"
          class="h-10 px-5 bg-gray-900 hover:bg-black text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          Reset Filters
        </button>

      </div>
    </section>
  `
})
export class CasesFilterComponent implements OnInit {
  @Output() filterChange = new EventEmitter<CasesListFilter>();
  @Output() filterReset = new EventEmitter<void>();

  filter: CasesListFilter = {};
  selectedCity: LocationOption | null = null;
  selectedZone: LocationOption | null = null;
  selectedSubzone: LocationOption | null = null;

  cities: LocationOption[] = [];
  zones: LocationOption[] = [];
  subzones: LocationOption[] = [];
  caseTypes: LocationOption[] = [];

  readonly caseStatuses: LocationOption[] = [
    { id: 1, name: 'Registered', latitude: 0, longitude: 0 },
    { id: 2, name: 'Assigned', latitude: 0, longitude: 0 },
    { id: 3, name: 'Arrived', latitude: 0, longitude: 0 },
    { id: 4, name: 'Closed', latitude: 0, longitude: 0 },
    { id: 5, name: 'Rejected', latitude: 0, longitude: 0 },
    { id: 6, name: 'Duplicate', latitude: 0, longitude: 0 },
  ];

  private readonly geoService = inject(GeoService);
  private readonly casesService = inject(CasesService);

  async ngOnInit(): Promise<void> {
    this.cities = await firstValueFrom(this.geoService.getCities());
    this.caseTypes = await firstValueFrom(this.casesService.getCasesType());
  }

  async onCityChange(city: LocationOption): Promise<void> {
    this.filter.cityId = city?.id;
    this.selectedZone = null;
    this.selectedSubzone = null;
    this.filter.zoneId = undefined;
    this.filter.subZoneId = undefined;
    this.zones = city?.id ? await firstValueFrom(this.geoService.getZones(city.id)) : [];
    this.subzones = [];
    this.emit();
  }

  async onZoneChange(zone: LocationOption): Promise<void> {
    this.filter.zoneId = zone?.id;
    this.selectedSubzone = null;
    this.filter.subZoneId = undefined;
    this.subzones = zone?.id ? await firstValueFrom(this.geoService.getSubzones(zone.id)) : [];
    this.emit();
  }

  onSubzoneChange(subzone: LocationOption): void {
    this.filter.subZoneId = subzone?.id;
    this.emit();
  }

  emit(): void {
    this.filterChange.emit({ ...this.filter });
  }

  reset(): void {
    this.filter = {};
    this.selectedCity = null;
    this.selectedZone = null;
    this.selectedSubzone = null;
    this.zones = [];
    this.subzones = [];
    this.filterReset.emit();
  }
}

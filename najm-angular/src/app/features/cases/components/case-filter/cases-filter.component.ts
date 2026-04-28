import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription, firstValueFrom } from 'rxjs';
import { LanguageService } from '../../../../core/language.service';
import { GeoService } from '../../../../data-access/services/geo.service';
import { LocationOption } from '../../../../models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';
import { CasesService } from '../../services/cases.service';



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
  imports: [CommonModule, FormsModule, CustomSelectComponent, TranslatePipe],
  template: `
    <section class="bg-[#F3F3F3] rounded-2xl border border-gray-100 shadow-sm p-5">
      <div class="grid gap-3 items-end" style="grid-template-columns: repeat(5, minmax(0,1fr)) auto">

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'cases.city' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedCity"
            (ngModelChange)="onCityChange($event)"
            [options]="cities"
            labelKey="name"
            arabicLabelKey="nameAr"
            [placeholder]="ls.instant('filter.pleaseSelect')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'cases.zone' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedZone"
            (ngModelChange)="onZoneChange($event)"
            [options]="zones"
            labelKey="name"
            arabicLabelKey="nameAr"
            [placeholder]="ls.instant('filter.allZones')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'cases.subzone' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedSubzone"
            (ngModelChange)="onSubzoneChange($event)"
            [options]="subzones"
            labelKey="name"
            arabicLabelKey="nameAr"
            [placeholder]="ls.instant('filter.allSubzones')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">{{ 'cases.caseType' | translate }}</span>
          <app-custom-select
            [(ngModel)]="filter.caseType"
            (ngModelChange)="emit()"
            [options]="caseTypes"
            labelKey="name"
            arabicLabelKey="nameAr"
            valueKey="id"
            [placeholder]="ls.instant('filter.allTypes')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">{{ 'cases.status' | translate }}</span>
          <app-custom-select
            [(ngModel)]="filter.status"
            (ngModelChange)="emit()"
            [options]="caseStatuses"
            labelKey="name"
            valueKey="id"
            [placeholder]="ls.instant('filter.allStatuses')">
          </app-custom-select>
        </label>

        <button type="button" (click)="reset()"
          class="h-10 px-5 bg-gray-900 hover:bg-black text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          {{ 'filter.reset' | translate }}
        </button>

      </div>
    </section>
  `
})
export class CasesFilterComponent implements OnInit, OnDestroy {
  @Output() filterChange = new EventEmitter<CasesListFilter>();
  @Output() filterReset = new EventEmitter<void>();

  readonly ls = inject(LanguageService);
  private readonly geoService = inject(GeoService);
  private readonly casesService = inject(CasesService);
  private langSub?: Subscription;

  filter: CasesListFilter = {};
  selectedCity: LocationOption | null = null;
  selectedZone: LocationOption | null = null;
  selectedSubzone: LocationOption | null = null;

  cities: LocationOption[] = [];
  zones: LocationOption[] = [];
  subzones: LocationOption[] = [];
  caseTypes: LocationOption[] = [];
  caseStatuses: LocationOption[] = [];

  async ngOnInit(): Promise<void> {
    this.buildStaticOptions();
    this.langSub = this.ls.translations$.subscribe(() => this.buildStaticOptions());
    this.cities = await firstValueFrom(this.geoService.getCities());
    this.caseTypes = await firstValueFrom(this.casesService.getCasesType());
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

  private buildStaticOptions(): void {
    this.caseStatuses = [
      { id: 1, name: this.ls.instant('cases.statusRegistered'), latitude: 0, longitude: 0 },
      { id: 2, name: this.ls.instant('cases.statusAssigned'),   latitude: 0, longitude: 0 },
      { id: 3, name: this.ls.instant('cases.statusArrived'),    latitude: 0, longitude: 0 },
      { id: 4, name: this.ls.instant('cases.statusClosed'),     latitude: 0, longitude: 0 },
      { id: 5, name: this.ls.instant('cases.statusRejected'),   latitude: 0, longitude: 0 },
      { id: 6, name: this.ls.instant('cases.statusDuplicate'),  latitude: 0, longitude: 0 },
    ];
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

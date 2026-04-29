import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription, firstValueFrom } from 'rxjs';
import { LanguageService } from '../../../../core/language.service';
import { GeoService } from '../../../../data-access/services/geo.service';
import { LocationOption } from '../../../../shared/models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';

export interface SurveyorsListFilter {
  cityId?: number;
  zoneId?: number;
  subZoneId?: number;
  status?: number;
  vehicleType?: number;
}

@Component({
  selector: 'app-surveyors-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, TranslatePipe],
  templateUrl: './surveyors-filter.component.html',
})
export class SurveyorsFilterComponent implements OnInit, OnDestroy {
  @Output() filterChange = new EventEmitter<SurveyorsListFilter>();
  @Output() filterReset = new EventEmitter<void>();

  readonly ls = inject(LanguageService);
  private readonly geoService = inject(GeoService);
  private langSub?: Subscription;

  filter: SurveyorsListFilter = {};
  selectedCity: LocationOption | null = null;
  selectedZone: LocationOption | null = null;
  selectedSubzone: LocationOption | null = null;

  cities: LocationOption[] = [];
  zones: LocationOption[] = [];
  subzones: LocationOption[] = [];
  surveyorStatuses: LocationOption[] = [];
  vehicleTypes: LocationOption[] = [];

  async ngOnInit(): Promise<void> {
    this.buildStaticOptions();
    this.langSub = this.ls.translations$.subscribe(() => this.buildStaticOptions());
    this.cities = await firstValueFrom(this.geoService.getCities());
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

  private buildStaticOptions(): void {
    this.surveyorStatuses = [
      { id: 1, name: this.ls.instant('surveyors.statusActive'),  latitude: 0, longitude: 0 },
      { id: 2, name: this.ls.instant('surveyors.statusOffline'), latitude: 0, longitude: 0 },
      { id: 3, name: this.ls.instant('surveyors.statusOnBreak'), latitude: 0, longitude: 0 },
    ];
    this.vehicleTypes = [
      { id: 1, name: this.ls.instant('surveyors.vehicleCar'),        latitude: 0, longitude: 0 },
      { id: 2, name: this.ls.instant('surveyors.vehicleMotorcycle'), latitude: 0, longitude: 0 },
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

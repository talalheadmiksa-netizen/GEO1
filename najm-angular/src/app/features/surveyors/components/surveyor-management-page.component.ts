import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CustomSelectComponent } from '../../../ui-system/custom-select/custom-select.component';
import { ApiService } from '../../../core/api.service';
import { LanguageService } from '../../../core/language.service';
import { GeoService } from '../../../data-access/services/geo.service';
import { LocationOption, SurveyorTypeEnum, SurveyorStatusEnum } from '../../../models/domain.models';
import { CoordinatePickerComponent, CoordinateValue, isCoordinateInsideArea } from '../../../shared/components/coordinate-picker/coordinate-picker.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { FormValidation } from '../../../ui-system/form-validation';
import { MODAL_DATA, MODAL_REF } from '../../../ui-system/model/modal.tokens';
import { ToastService } from '../../../ui-system/toast/toast.service';


const INPUT_BASE = 'h-10 w-full border rounded-xl bg-white text-sm text-gray-800 placeholder-gray-400 outline-none transition-all duration-200';

@Component({
  selector: 'app-surveyor-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, CoordinatePickerComponent, TranslatePipe],
  template: `
    <div *ngIf="!fetchLoading" class="flex flex-col gap-6">

      <p class="text-sm text-gray-400 -mt-1">{{ 'surveyors.fillDetails' | translate }}</p>

      <div class="grid grid-cols-2 gap-x-4 gap-y-5">

        <!-- Name -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'surveyors.fullName' | translate }}</span>
          <div class="relative">
            <img src="assets/icons/user.svg"
                 class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none rtl:left-auto rtl:right-3"
                 alt="" />
            <input
              [(ngModel)]="model.name"
              type="text"
              [placeholder]="ls.instant('surveyors.namePlaceholder')"
              class="${INPUT_BASE} pl-8 pr-3.5 rtl:pl-3.5 rtl:pr-8"
              [ngClass]="v.inputBorder(model.name)">
          </div>
          <span *ngIf="v.showError(model.name)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Status -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'surveyors.status' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.status"
            [options]="statusOptions"
            labelKey="name"
            arabicLabelKey="nameAr"
            valueKey="id"
            [invalid]="v.selectInvalid(model.status)"
            [placeholder]="ls.instant('common.selectStatus')">
          </app-custom-select>
          <span *ngIf="v.showError(model.status)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Vehicle Type -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'surveyors.vehicleType' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.vehicleType"
            [options]="vehicleTypeOptions"
            labelKey="name"
            arabicLabelKey="nameAr"
            valueKey="id"
            [invalid]="v.selectInvalid(model.vehicleType)"
            [placeholder]="ls.instant('common.selectVehicle')">
          </app-custom-select>
          <span *ngIf="v.showError(model.vehicleType)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Divider -->
        <div class="col-span-2 border-t border-gray-100"></div>

        <!-- City -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'surveyors.city' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedCity"
            (ngModelChange)="onCityChange($event)"
            [options]="cities"
            labelKey="name"
            arabicLabelKey="nameAr"
            [invalid]="v.selectInvalid(model.cityId)"
            [placeholder]="ls.instant('common.selectCity')">
          </app-custom-select>
          <span *ngIf="v.showError(model.cityId)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Zone -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'surveyors.zone' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedZone"
            (ngModelChange)="onZoneChange($event)"
            [options]="zones"
            labelKey="name"
            arabicLabelKey="nameAr"
            [invalid]="v.selectInvalid(model.zoneId)"
            [placeholder]="selectedCity ? ls.instant('common.selectZone') : ls.instant('common.selectCityFirst')">
          </app-custom-select>
          <span *ngIf="v.showError(model.zoneId)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Subzone -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'surveyors.subzone' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedSubzone"
            (ngModelChange)="onSubzoneChange($event)"
            [options]="subzones"
            labelKey="name"
            arabicLabelKey="nameAr"
            [invalid]="v.selectInvalid(model.subzoneId)"
            [placeholder]="selectedZone ? ls.instant('common.selectSubzone') : ls.instant('common.selectZoneFirst')">
          </app-custom-select>
          <span *ngIf="v.showError(model.subzoneId)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Divider -->
        <div class="col-span-2 border-t border-gray-100"></div>

        <app-coordinate-picker
          class="col-span-2"
          [latitude]="model.latitude"
          [longitude]="model.longitude"
          [area]="selectedSubzone"
          [nearbyAreas]="subzones"
          [submitted]="v.submitted"
          [latitudeLabel]="ls.instant('surveyors.latitude')"
          [longitudeLabel]="ls.instant('surveyors.longitude')"
          [latitudePlaceholder]="ls.instant('surveyors.latPlaceholder')"
          [longitudePlaceholder]="ls.instant('surveyors.lngPlaceholder')"
          [requiredText]="ls.instant('common.mustBePositive')"
          [selectAreaText]="ls.instant('common.selectSubzoneToPickLocation')"
          [outsideAreaText]="ls.instant('common.coordinatesOutsideArea')"
          theme="blue"
          (coordinateChange)="onCoordinateChange($event)"
          (coordinateValidityChange)="coordinatesInSelectedArea = $event">
        </app-coordinate-picker>

      </div>

      <!-- Footer -->
      <div class="flex justify-end pt-1">
        <button
          (click)="submit()"
          [disabled]="loading"
          class="flex items-center gap-2 px-5 py-2.5
                 bg-blue-500 hover:bg-blue-600 active:bg-blue-700
                 text-white text-sm font-semibold rounded-xl shadow-sm
                 disabled:opacity-60 disabled:cursor-not-allowed
                 transition-colors duration-200">
          <span *ngIf="loading"
                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0">
          </span>
          <img *ngIf="!loading && isEditMode" src="assets/icons/pencil-white.svg" class="w-4 h-4 shrink-0" alt="" />
          <img *ngIf="!loading && !isEditMode" src="assets/icons/plus-white.svg" class="w-4 h-4 shrink-0" alt="" />
          {{ loading ? ls.instant(isEditMode ? 'surveyors.updating' : 'surveyors.creating') : ls.instant(isEditMode ? 'surveyors.updateBtn' : 'surveyors.createBtn') }}
        </button>
      </div>

    </div>

    <!-- Fetch loading overlay -->
    <div *ngIf="fetchLoading" class="flex flex-col items-center justify-center py-16 gap-3">
      <span class="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></span>
      <span class="text-sm text-gray-400">{{ 'surveyors.loadingDetails' | translate }}</span>
    </div>
  `,
})
export class SurveyorManagementPageComponent implements OnInit {
  data = inject<{ id?: string } | null>(MODAL_DATA);
  modalRef = inject(MODAL_REF);

  private readonly api = inject(ApiService);
  private readonly geoService = inject(GeoService);
  private readonly toast = inject(ToastService);
  readonly ls = inject(LanguageService);

  readonly isEditMode = !!this.data?.id;
  loading = false;
  fetchLoading = false;

  readonly v = new FormValidation(
    'border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50'
  );

  cities: LocationOption[] = [];
  zones: LocationOption[] = [];
  subzones: LocationOption[] = [];

  selectedCity: LocationOption | null = null;
  selectedZone: LocationOption | null = null;
  selectedSubzone: LocationOption | null = null;
  coordinatesInSelectedArea = false;

  readonly statusOptions = [
    { id: 1, name: 'Active',    nameAr: 'نشط'         },
    { id: 2, name: 'Offline',   nameAr: 'غير متصل'    },
    { id: 3, name: 'On Break',  nameAr: 'في استراحة'  },
  ];

  readonly vehicleTypeOptions = [
    { id: SurveyorTypeEnum.Car,        name: 'Car',        nameAr: 'سيارة'       },
    { id: SurveyorTypeEnum.Motorcycle, name: 'Motorcycle', nameAr: 'دراجة نارية' },
  ];

  model = {
    name: '',
    status: SurveyorStatusEnum.Active,
    vehicleType: SurveyorTypeEnum.Car,
    cityId: 0,
    zoneId: 0,
    subzoneId: 0,
    latitude: 0,
    longitude: 0,
  };

  async ngOnInit(): Promise<void> {
    this.cities = await firstValueFrom(this.geoService.getCities());

    if (this.isEditMode) {
      this.fetchLoading = true;
      try {
        const details = await firstValueFrom(this.api.GetSurveyorDetails(this.data!.id!));
        this.model = {
          name: details.name ?? '',
          status: details.status ?? SurveyorStatusEnum.Active,
          vehicleType: details.vehicleType ?? SurveyorTypeEnum.Car,
          cityId: details.cityId ?? 0,
          zoneId: details.zoneId ?? 0,
          subzoneId: details.subzoneId ?? 0,
          latitude: details.latitude ?? 0,
          longitude: details.longitude ?? 0,
        };
        await this.prefillCascades(this.model.cityId, this.model.zoneId, this.model.subzoneId);
      } finally {
        this.fetchLoading = false;
      }
    }
  }

  private async prefillCascades(cityId: number, zoneId: number, subzoneId: number): Promise<void> {
    this.selectedCity = this.cities.find(c => c.id === cityId) ?? null;
    if (!this.selectedCity) return;

    this.zones = await firstValueFrom(this.geoService.getZones(cityId));
    this.selectedZone = this.zones.find(z => z.id === zoneId) ?? null;
    if (!this.selectedZone) return;

    this.subzones = await firstValueFrom(this.geoService.getSubzones(zoneId));
    this.selectedSubzone = this.subzones.find(s => s.id === subzoneId) ?? null;
    this.updateCoordinateValidity();
  }

  async onCityChange(city: LocationOption): Promise<void> {
    this.model.cityId = city?.id ?? 0;
    this.selectedZone = null;
    this.selectedSubzone = null;
    this.model.zoneId = 0;
    this.model.subzoneId = 0;
    this.model.latitude = 0;
    this.model.longitude = 0;
    this.coordinatesInSelectedArea = false;
    this.zones = city?.id ? await firstValueFrom(this.geoService.getZones(city.id)) : [];
    this.subzones = [];
  }

  async onZoneChange(zone: LocationOption): Promise<void> {
    this.model.zoneId = zone?.id ?? 0;
    this.selectedSubzone = null;
    this.model.subzoneId = 0;
    this.model.latitude = 0;
    this.model.longitude = 0;
    this.coordinatesInSelectedArea = false;
    this.subzones = zone?.id ? await firstValueFrom(this.geoService.getSubzones(zone.id)) : [];
  }

  onSubzoneChange(subzone: LocationOption): void {
    this.model.subzoneId = subzone?.id ?? 0;
    this.model.latitude = subzone?.latitude ?? 0;
    this.model.longitude = subzone?.longitude ?? 0;
    this.updateCoordinateValidity();
  }

  onCoordinateChange(value: CoordinateValue): void {
    this.model.latitude = value.latitude;
    this.model.longitude = value.longitude;
    this.updateCoordinateValidity();
  }

  private isFormValid(): boolean {
    return (
      !this.v.isBlank(this.model.name) &&
      !this.v.isBlank(this.model.cityId) &&
      !this.v.isBlank(this.model.zoneId) &&
      !this.v.isBlank(this.model.subzoneId) &&
      !this.v.isCoordInvalid(this.model.latitude) &&
      !this.v.isCoordInvalid(this.model.longitude) &&
      this.coordinatesInSelectedArea
    );
  }

  private updateCoordinateValidity(): void {
    this.coordinatesInSelectedArea = isCoordinateInsideArea(
      this.model.latitude,
      this.model.longitude,
      this.selectedSubzone,
      this.subzones,
    );
  }

  submit(): void {
    this.v.submitted = true;
    if (!this.isFormValid()) return;

    this.loading = true;
    const payload = {
      id: this.isEditMode ? this.data!.id! : "",
      name: this.model.name,
      status: this.model.status,
      vehicleType: this.model.vehicleType,
      cityId: this.model.cityId,
      zoneId: this.model.zoneId,
      subzoneId: this.model.subzoneId,
      latitude: this.model.latitude,
      longitude: this.model.longitude,
      cityNameEn: this.selectedCity?.name ?? '',
      cityNameAr: this.selectedCity?.nameAr ?? '',
      zoneNameEn: this.selectedZone?.name ?? '',
      zoneNameAr: this.selectedZone?.nameAr ?? '',
      subZoneNameEn: this.selectedSubzone?.name ?? '',
      subZoneNameAr: this.selectedSubzone?.nameAr ?? '',
    };
    const request$ = this.isEditMode
      ? this.api.updateSurveyor(payload)
      : this.api.createSurveyor(payload);

    request$.subscribe({
      next: () => {
        this.loading = false;
        this.toast.success(this.ls.instant(this.isEditMode ? 'surveyors.updateSuccess' : 'surveyors.createSuccess'));
        this.modalRef.close(payload);
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message ?? this.ls.instant(this.isEditMode ? 'surveyors.updateFail' : 'surveyors.createFail'));
      }
    });
  }
}

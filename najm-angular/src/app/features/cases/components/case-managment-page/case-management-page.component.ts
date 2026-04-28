import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../../core/api.service';
import { LanguageService } from '../../../../core/language.service';
import { GeoService } from '../../../../data-access/services/geo.service';
import { LocationOption, CaseTypeEnum, CaseStatusEnum } from '../../../../models/domain.models';
import { CoordinatePickerComponent, CoordinateValue, isCoordinateInsideArea } from '../../../../shared/components/coordinate-picker/coordinate-picker.component';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';
import { FormValidation } from '../../../../ui-system/form-validation';
import { MODAL_DATA, MODAL_REF } from '../../../../ui-system/model/modal.tokens';
import { ToastService } from '../../../../ui-system/toast/toast.service';

const INPUT_BASE = 'h-10 w-full border rounded-xl bg-white text-sm text-gray-800 placeholder-gray-400 outline-none transition-all duration-200';

@Component({
  selector: 'app-case-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, CoordinatePickerComponent, TranslatePipe],
  template: `
    <div *ngIf="!fetchLoading" class="flex flex-col gap-6">

      <p class="text-sm text-gray-400 -mt-1">{{ 'cases.fillDetails' | translate }}</p>

      <div class="grid grid-cols-2 gap-x-4 gap-y-5">

        <!-- Case Number -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'cases.caseNumber' | translate }}</span>
          <input
            [(ngModel)]="model.caseNumber"
            type="text"
            [placeholder]="ls.instant('cases.caseNumberPlaceholder')"
            class="${INPUT_BASE} px-3.5"
            [ngClass]="v.inputBorder(model.caseNumber)">
          <span *ngIf="v.showError(model.caseNumber)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Case Type -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'cases.caseType' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.caseType"
            [options]="caseTypeOptions"
            labelKey="name"
            arabicLabelKey="nameAr"
            valueKey="id"
            [invalid]="v.selectInvalid(model.caseType)"
            [placeholder]="ls.instant('common.selectType')">
          </app-custom-select>
          <span *ngIf="v.showError(model.caseType)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span>
        </label>

        <!-- Divider -->
        <div class="col-span-2 border-t border-gray-100"></div>

        <!-- City -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'cases.city' | translate }}</span>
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
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'cases.zone' | translate }}</span>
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
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">{{ 'cases.subzone' | translate }}</span>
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
          [latitudeLabel]="ls.instant('cases.latitude')"
          [longitudeLabel]="ls.instant('cases.longitude')"
          [latitudePlaceholder]="ls.instant('cases.latPlaceholder')"
          [longitudePlaceholder]="ls.instant('cases.lngPlaceholder')"
          [requiredText]="ls.instant('common.mustBePositive')"
          [selectAreaText]="ls.instant('common.selectSubzoneToPickLocation')"
          [outsideAreaText]="ls.instant('common.coordinatesOutsideArea')"
          theme="emerald"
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
                 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700
                 text-white text-sm font-semibold rounded-xl shadow-sm
                 disabled:opacity-60 disabled:cursor-not-allowed
                 transition-colors duration-200">
          <span *ngIf="loading"
                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0">
          </span>
          <img *ngIf="!loading && isEditMode" src="assets/icons/pencil-white.svg" class="w-4 h-4 shrink-0" alt="" />
          <img *ngIf="!loading && !isEditMode" src="assets/icons/plus-white.svg" class="w-4 h-4 shrink-0" alt="" />
          {{ loading ? ls.instant(isEditMode ? 'cases.updating' : 'cases.creating') : ls.instant(isEditMode ? 'cases.updateBtn' : 'cases.createBtn') }}
        </button>
      </div>

    </div>

    <!-- Fetch loading overlay -->
    <div *ngIf="fetchLoading" class="flex flex-col items-center justify-center py-16 gap-3">
      <span class="w-7 h-7 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></span>
      <span class="text-sm text-gray-400">{{ 'cases.loadingDetails' | translate }}</span>
    </div>
  `,
})
export class CaseManagementPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly geoService = inject(GeoService);
  private readonly toast = inject(ToastService);
  readonly ls = inject(LanguageService);

  data = inject<{ id?: string } | null>(MODAL_DATA);
  modalRef = inject(MODAL_REF);

  readonly isEditMode = !!this.data?.id;
  loading = false;
  fetchLoading = false;

  readonly v = new FormValidation(
    'border-gray-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50'
  );

  cities: LocationOption[] = [];
  zones: LocationOption[] = [];
  subzones: LocationOption[] = [];

  selectedCity: LocationOption | null = null;
  selectedZone: LocationOption | null = null;
  selectedSubzone: LocationOption | null = null;
  coordinatesInSelectedArea = false;

  readonly caseTypeOptions = [
    { id: CaseTypeEnum.Normal, name: 'Normal', nameAr: 'عادي' },
    { id: CaseTypeEnum.RMS,    name: 'RMS',    nameAr: 'RMS'  },
  ];

  model = {
    status: CaseStatusEnum.Registered,
    caseNumber: '',
    caseType: CaseTypeEnum.Normal,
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
        const details = await firstValueFrom(this.api.getCaseById(this.data!.id!));
        this.model = {
          status: details.status ?? CaseStatusEnum.Registered,
          caseNumber: details.caseNumber ?? '',
          caseType: details.caseType ?? CaseTypeEnum.Normal,
          cityId: details.cityId ?? 0,
          zoneId: details.zoneId ?? 0,
          subzoneId: details.subzoneId ?? 0,
          latitude: details.latitude ?? 0,
          longitude: details.longitude ?? 0,
        };
        await this.prefillCascades(details.cityId, details.zoneId, details.subzoneId);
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
      !this.v.isBlank(this.model.caseNumber) &&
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
      status: this.isEditMode ? this.model.status : CaseStatusEnum.Registered,
      caseNumber: this.model.caseNumber,
      caseType: this.model.caseType,
      cityId: this.model.cityId,
      zoneId: this.model.zoneId,
      subzoneId: this.model.subzoneId,
      latitude: this.model.latitude,
      longitude: this.model.longitude,
      cityNameEn: this.selectedCity?.name ?? '',
      zoneNameEn: this.selectedZone?.name ?? '',
      subZoneNameEn: this.selectedSubzone?.name ?? '',
    };


    const request$ = this.isEditMode
      ? this.api.updateCase(payload)
      : this.api.createCase(payload);

    request$.subscribe({
      next: () => {
        this.loading = false;
        this.toast.success(this.ls.instant(this.isEditMode ? 'cases.updateSuccess' : 'cases.createSuccess'));
        this.modalRef.close(payload);
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message ?? this.ls.instant(this.isEditMode ? 'cases.updateFail' : 'cases.createFail'));
      }
    });
  }
}

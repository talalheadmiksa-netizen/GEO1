import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { CaseTypeEnum, LocationOption } from '../../models/domain.models';
import { MODAL_DATA, MODAL_REF } from '../../ui-system/model/modal.tokens';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';
import { GeoService } from '../../data-access/services/geo.service';
import { ToastService } from '../../ui-system/toast/toast.service';
import { FormValidation } from '../../ui-system/form-validation';

const INPUT_BASE = 'h-10 w-full border rounded-xl bg-white text-sm text-gray-800 placeholder-gray-400 outline-none transition-all duration-200';

@Component({
  selector: 'app-case-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent],
  template: `
    <div class="flex flex-col gap-6">

      <p class="text-sm text-gray-400 -mt-1">
        Fill in the details below to register a new case in the system.
      </p>

      <div class="grid grid-cols-2 gap-x-4 gap-y-5">

        <!-- Case Number -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Case Number</span>
          <input
            [(ngModel)]="model.caseNumber"
            type="text"
            placeholder="e.g. CASE-2026-0001"
            class="${INPUT_BASE} px-3.5"
            [ngClass]="v.inputBorder(model.caseNumber)">
          <span *ngIf="v.showError(model.caseNumber)" class="text-xs text-red-500">This field is required.</span>
        </label>

        <!-- Case Type -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Case Type</span>
          <app-custom-select
            [(ngModel)]="model.caseType"
            [options]="caseTypeOptions"
            labelKey="name"
            valueKey="id"
            [invalid]="v.selectInvalid(model.caseType)"
            placeholder="Select type">
          </app-custom-select>
          <span *ngIf="v.showError(model.caseType)" class="text-xs text-red-500">This field is required.</span>
        </label>

        <!-- Divider -->
        <div class="col-span-2 border-t border-gray-100"></div>

        <!-- City -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">City</span>
          <app-custom-select
            [(ngModel)]="selectedCity"
            (ngModelChange)="onCityChange($event)"
            [options]="cities"
            labelKey="name"
            [invalid]="v.selectInvalid(model.cityId)"
            placeholder="Select city">
          </app-custom-select>
          <span *ngIf="v.showError(model.cityId)" class="text-xs text-red-500">This field is required.</span>
        </label>

        <!-- Zone -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Zone</span>
          <app-custom-select
            [(ngModel)]="selectedZone"
            (ngModelChange)="onZoneChange($event)"
            [options]="zones"
            labelKey="name"
            [invalid]="v.selectInvalid(model.zoneId)"
            placeholder="{{ selectedCity ? 'Select zone' : 'Select city first' }}">
          </app-custom-select>
          <span *ngIf="v.showError(model.zoneId)" class="text-xs text-red-500">This field is required.</span>
        </label>

        <!-- Subzone -->
        <label class="flex flex-col gap-1.5 col-span-2">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Subzone</span>
          <app-custom-select
            [(ngModel)]="selectedSubzone"
            (ngModelChange)="onSubzoneChange($event)"
            [options]="subzones"
            labelKey="name"
            [invalid]="v.selectInvalid(model.subzoneId)"
            placeholder="{{ selectedZone ? 'Select subzone' : 'Select zone first' }}">
          </app-custom-select>
          <span *ngIf="v.showError(model.subzoneId)" class="text-xs text-red-500">This field is required.</span>
        </label>

        <!-- Divider -->
        <div class="col-span-2 border-t border-gray-100"></div>

        <!-- Latitude -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Latitude</span>
          <div class="relative">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none"
                 fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
              <circle cx="12" cy="9" r="2.5"/>
            </svg>
            <input
              [(ngModel)]="model.latitude"
              type="number"
              step="0.0001"
              placeholder="24.7136"
              class="${INPUT_BASE} pl-8 pr-3.5"
              [ngClass]="v.coordBorder(model.latitude)">
          </div>
          <span *ngIf="v.showCoordError(model.latitude)" class="text-xs text-red-500">Must be greater than 0.</span>
        </label>

        <!-- Longitude -->
        <label class="flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Longitude</span>
          <div class="relative">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none"
                 fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round"
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
              <circle cx="12" cy="9" r="2.5"/>
            </svg>
            <input
              [(ngModel)]="model.longitude"
              type="number"
              step="0.0001"
              placeholder="46.6753"
              class="${INPUT_BASE} pl-8 pr-3.5"
              [ngClass]="v.coordBorder(model.longitude)">
          </div>
          <span *ngIf="v.showCoordError(model.longitude)" class="text-xs text-red-500">Must be greater than 0.</span>
        </label>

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
          <svg *ngIf="!loading" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor"
               viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
          </svg>
          {{ loading ? 'Creating...' : 'Create Case' }}
        </button>
      </div>

    </div>
  `,
})
export class CaseManagementPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly geoService = inject(GeoService);
  private readonly toast = inject(ToastService);

  data = inject(MODAL_DATA);
  modalRef = inject(MODAL_REF);

  loading = false;

  readonly v = new FormValidation(
    'border-gray-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50'
  );

  cities: LocationOption[] = [];
  zones: LocationOption[] = [];
  subzones: LocationOption[] = [];

  selectedCity: LocationOption | null = null;
  selectedZone: LocationOption | null = null;
  selectedSubzone: LocationOption | null = null;

  readonly caseTypeOptions = [
    { id: CaseTypeEnum.Normal, name: 'Normal' },
    { id: CaseTypeEnum.RMS, name: 'RMS' },
  ];

  model = {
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
  }

  async onCityChange(city: LocationOption): Promise<void> {
    this.model.cityId = city?.id ?? 0;
    this.selectedZone = null;
    this.selectedSubzone = null;
    this.model.zoneId = 0;
    this.model.subzoneId = 0;
    this.zones = city?.id ? await firstValueFrom(this.geoService.getZones(city.id)) : [];
    this.subzones = [];
  }

  async onZoneChange(zone: LocationOption): Promise<void> {
    this.model.zoneId = zone?.id ?? 0;
    this.selectedSubzone = null;
    this.model.subzoneId = 0;
    this.subzones = zone?.id ? await firstValueFrom(this.geoService.getSubzones(zone.id)) : [];
  }

  onSubzoneChange(subzone: LocationOption): void {
    this.model.subzoneId = subzone?.id ?? 0;
  }

  private isFormValid(): boolean {
    return (
      !this.v.isBlank(this.model.caseNumber) &&
      !this.v.isBlank(this.model.cityId) &&
      !this.v.isBlank(this.model.zoneId) &&
      !this.v.isBlank(this.model.subzoneId) &&
      !this.v.isCoordInvalid(this.model.latitude) &&
      !this.v.isCoordInvalid(this.model.longitude)
    );
  }

  submit(): void {
    this.v.submitted = true;
    if (!this.isFormValid()) return;

    this.loading = true;
    const payload = {
      caseNumber: this.model.caseNumber,
      caseType: this.model.caseType,
      cityId: this.model.cityId,
      zoneId: this.model.zoneId,
      subzoneId: this.model.subzoneId,
      latitude: this.model.latitude,
      longitude: this.model.longitude
    };
    this.api.createCase(payload).subscribe({
      next: () => {
        this.loading = false;
        this.toast.success('Case created successfully.');
        this.modalRef.close(payload);
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message ?? 'Failed to create case. Please try again.');
      }
    });
  }
}

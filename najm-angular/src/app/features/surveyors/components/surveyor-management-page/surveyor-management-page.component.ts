import { CommonModule } from "@angular/common";
import { Component, OnInit, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { firstValueFrom } from "rxjs";
import { ApiService } from "../../../../core/api.service";
import { LanguageService } from "../../../../core/language.service";
import { GeoService } from "../../../../data-access/services/geo.service";
import { LocationOption, SurveyorTypeEnum, SurveyorStatusEnum } from "../../../../shared/models/domain.models";
import { CoordinatePickerComponent, CoordinateValue, isCoordinateInsideArea } from "../../../../shared/components/coordinate-picker/coordinate-picker.component";
import { TranslatePipe } from "../../../../shared/pipes/translate.pipe";
import { CustomSelectComponent } from "../../../../ui-system/custom-select/custom-select.component";
import { FormValidation } from "../../../../ui-system/form-validation";
import { MODAL_DATA, MODAL_REF } from "../../../../ui-system/model/modal.tokens";
import { ToastService } from "../../../../ui-system/toast/toast.service";



@Component({
  selector: 'app-surveyor-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, CoordinatePickerComponent, TranslatePipe],
  templateUrl: './surveyor-management-page.component.html',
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

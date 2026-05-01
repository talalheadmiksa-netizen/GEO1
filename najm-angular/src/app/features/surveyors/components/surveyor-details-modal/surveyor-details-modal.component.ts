import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { LanguageService } from '../../../../core';
import { Surveyor, UIHelper, TranslatePipe, CaseItem, UtcToLocalDatePipe } from '../../../../shared';
import { MODAL_DATA, MODAL_REF, ModelService } from '../../../../ui-system';
import { CasesService } from '../../../cases';
import { SurveyorsService } from '../../services/surveyors.service';
import {
  LocationMapModalComponent,
  LocationMapModalData,
} from '../../../../shared/components/location-map-modal/location-map-modal.component';

@Component({
  selector: 'app-surveyor-details-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe, UtcToLocalDatePipe],
  templateUrl: './surveyor-details-modal.component.html',
})
export class SurveyorDetailsModalComponent implements OnInit {
  surveyor: Surveyor = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly caseService = inject(CasesService);
  private readonly surveyorsService = inject(SurveyorsService);
  private readonly modal = inject(ModelService);
  readonly ls = inject(LanguageService);
  readonly UIHelper = UIHelper;

  cases: {
    caseNumber: string;
    status: number;
    caseType: number;
    city: string;
    zone: string;
    etaMinutes: number;
    createdAt: string;
  }[] = [];
  loading = true;

  get initials(): string {
    return (this.surveyor.name ?? '?')
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0] ?? '')
      .join('')
      .toUpperCase();
  }

  /** Language-aware city name */
  get cityName(): string {
    return (this.ls.isRtl ? this.surveyor.cityNameAr : this.surveyor.cityNameEn) || this.surveyor.cityNameEn || '—';
  }

  /** Language-aware zone name */
  get zoneName(): string {
    return (this.ls.isRtl ? this.surveyor.zoneNameAr : this.surveyor.zoneNameEn) || this.surveyor.zoneNameEn || '—';
  }

  /** Language-aware subzone name */
  get subzoneName(): string {
    return (this.ls.isRtl ? this.surveyor.subZoneNameAr : this.surveyor.subZoneNameEn) || this.surveyor.subZoneNameEn || '—';
  }

  async ngOnInit(): Promise<void> {
    try {
      const surv = await firstValueFrom(this.surveyorsService.GetSurveyorDetails(this.surveyor.id));
      if (surv)
        this.surveyor = surv;
      const res = await firstValueFrom(this.caseService.GetCasesBySurveyorId(this.surveyor.id));
      this.cases = res.map((item: CaseItem) => ({
        caseNumber: item.caseNumber,
        status: item.status,
        caseType: item.caseType,
        city: (this.ls.isRtl ? item.cityNameAr : item.cityNameEn) || item.cityNameEn || '',
        zone: (this.ls.isRtl ? item.zoneNameAr : item.zoneNameEn) || item.zoneNameEn || '',
        etaMinutes: item.etaMinutes ?? 0,
        createdAt: item.registrationTimeUtc ?? '',
      }));
    } catch {
      this.cases = [];
    } finally {
      this.loading = false;
    }
  }

  openLocationMap(): void {
    this.modal.open<LocationMapModalData>({
      component: LocationMapModalComponent,
      title: this.surveyor.name ?? this.ls.instant('details.coordinates'),
      size: 'md',
      data: {
        latitude: this.surveyor.latitude,
        longitude: this.surveyor.longitude,
        label: this.surveyor.name ?? undefined,
        markerType: 'surveyor',
        vehicleType: this.surveyor.vehicleType,
        surveyorStatus: this.surveyor.status,
      },
    });
  }

  trackByCaseNumber(_: number, item: { caseNumber: string }): string {
    return item.caseNumber;
  }
}

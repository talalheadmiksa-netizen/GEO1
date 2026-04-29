import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../../core/api.service';
import { LanguageService } from '../../../../core/language.service';
import { Surveyor } from '../../../../shared/models/domain.models';
import { getCaseStatusClass } from '../../../../shared/constants/case-status.map';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { MODAL_DATA, MODAL_REF } from '../../../../ui-system/model/modal.tokens';


@Component({
  selector: 'app-surveyor-details-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './surveyor-details-modal.component.html',
})
export class SurveyorDetailsModalComponent implements OnInit {
  readonly surveyor: Surveyor = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly apiService = inject(ApiService);
  readonly ls = inject(LanguageService);

  cases: any[] = [];
  loading = true;
  getCaseStatusClass = getCaseStatusClass;

  getCaseStatusLabel(status: number): string {
    const map: Record<number, string> = {
      1: 'cases.statusRegistered',
      2: 'cases.statusAssigned',
      3: 'cases.statusArrived',
      4: 'cases.statusClosed',
      5: 'cases.statusRejected',
      6: 'cases.statusDuplicate',
    };
    return this.ls.instant(map[status] ?? 'cases.typeUnknown');
  }

  get headerGradient(): string {
    const m: Record<number, string> = {
      1: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
      2: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
      3: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
    };
    return m[this.surveyor.status] ?? 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }

  get statusLabel(): string {
    const map: Record<number, string> = {
      1: 'surveyors.statusActive',
      2: 'surveyors.statusOffline',
      3: 'surveyors.statusOnBreak',
    };
    return this.ls.instant(map[this.surveyor.status] ?? 'surveyors.unknown');
  }

  get vehicleLabel(): string {
    return this.ls.instant(this.surveyor.vehicleType === 1 ? 'surveyors.vehicleCar' : 'surveyors.vehicleMotorcycle');
  }

  get vehicleEmoji(): string {
    return this.surveyor.vehicleType === 1 ? '🚗' : '🏍';
  }

  get initials(): string {
    return (this.surveyor.name ?? '?')
      .split(' ')
      .slice(0, 2)
      .map(w => w[0] ?? '')
      .join('')
      .toUpperCase();
  }

  async ngOnInit(): Promise<void> {
    try {
      const res: any[] = await firstValueFrom(
        this.apiService.GetCasesBySurveyorId(this.surveyor.id)
      ) as any[];
      this.cases = res.map((item: any) => ({
        caseNumber: item?.caseNumber ?? item.caseNumber,
        status: item?.status ?? item.status,
        caseType: this.ls.instant(item?.caseType === 1 ? 'cases.typeNormal' : item?.caseType === 2 ? 'cases.typeRMS' : 'cases.typeUnknown'),
        city: item?.cityNameEn ?? item.cityNameEn,
        zone: item?.zoneNameEn ?? item.zoneNameEn,
        etaMinutes: item.etaMinutes,
        createdAt: item?.registrationTimeUtc ?? item.registrationTimeUtc,
      }));
    } catch {
      this.cases = [];
    } finally {
      this.loading = false;
    }
  }

  getDotClass(status: number): string {
    const m: Record<number, string> = {
      1: 'bg-blue-500 ring-blue-200',
      2: 'bg-amber-500 ring-amber-200',
      3: 'bg-emerald-500 ring-emerald-200',
      4: 'bg-slate-400 ring-slate-200',
      5: 'bg-red-500 ring-red-200',
      6: 'bg-purple-500 ring-purple-200',
    };
    return m[status] ?? 'bg-slate-400 ring-slate-200';
  }

  trackByCaseNumber(_: number, item: any): string {
    return item.caseNumber;
  }
}

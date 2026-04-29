import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../../core/api.service';
import { LanguageService } from '../../../../core/language.service';
import { Surveyor } from '../../../../shared/models/domain.models';
import { UIHelper } from '../../../../shared/ui-helpers/uiHelpers';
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
  readonly UIHelper = UIHelper;

  cases: any[] = [];
  loading = true;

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
        caseType: item?.caseType ?? item.caseType,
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

  trackByCaseNumber(_: number, item: any): string {
    return item.caseNumber;
  }
}

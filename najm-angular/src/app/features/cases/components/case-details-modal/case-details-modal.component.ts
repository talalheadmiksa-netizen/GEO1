import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { firstValueFrom } from 'rxjs';
;
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { ApiService } from '../../../../core/api.service';
import { LanguageService } from '../../../../core/language.service';
import { CaseItem } from '../../../../shared/models/domain.models';
import { getCaseStatusClass } from '../../../../shared/constants/case-status.map';
import { MODAL_DATA, MODAL_REF } from '../../../../ui-system/model/modal.tokens';

@Component({
  selector: 'app-case-details-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './case-details-modal.component.html',
})
export class CaseDetailsModalComponent implements OnInit {
  readonly caseItem: CaseItem = inject(MODAL_DATA);
  readonly modalRef = inject(MODAL_REF);
  private readonly api = inject(ApiService);
  private readonly ls = inject(LanguageService);

  details: CaseItem | null = null;
  loading = true;
  getCaseStatusClass = getCaseStatusClass;

  get statusLabel(): string {
    const key = this.caseStatusKey(this.details?.status ?? 0);
    return this.ls.instant(key);
  }

  get typeLabel(): string {
    const key = this.caseTypeKey(this.details?.caseType ?? 0);
    return this.ls.instant(key);
  }

  private caseStatusKey(status: number): string {
    const map: Record<number, string> = {
      1: 'cases.statusRegistered',
      2: 'cases.statusAssigned',
      3: 'cases.statusArrived',
      4: 'cases.statusClosed',
      5: 'cases.statusRejected',
      6: 'cases.statusDuplicate',
    };
    return map[status] ?? 'cases.typeUnknown';
  }

  private caseTypeKey(type: number): string {
    const map: Record<number, string> = {
      1: 'cases.typeNormal',
      2: 'cases.typeRMS',
    };
    return map[type] ?? 'cases.typeUnknown';
  }

  get headerGradient(): string {
    const map: Record<number, string> = {
      1: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      2: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      3: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      4: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
      5: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      6: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    };
    return map[this.details?.status ?? 0] ?? 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }

  async ngOnInit(): Promise<void> {
    try {
      this.details = await firstValueFrom(this.api.getCaseById(this.caseItem.id));
    } catch {
      this.details = this.caseItem;
    } finally {
      this.loading = false;
    }
  }
}

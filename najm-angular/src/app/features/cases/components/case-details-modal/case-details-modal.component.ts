import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { ApiService } from '../../../../core/api.service';
import { CaseItem } from '../../../../shared/models/domain.models';
import { UIHelper } from '../../../../shared/ui-helpers/uiHelpers';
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

  details: CaseItem | null = null;
  loading = true;
  readonly UIHelper = UIHelper;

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

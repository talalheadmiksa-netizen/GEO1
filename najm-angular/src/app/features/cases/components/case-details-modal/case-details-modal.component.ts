import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../../core';
import { CaseItem, UIHelper, TranslatePipe, UtcToLocalDatePipe } from '../../../../shared';
import { MODAL_DATA, MODAL_REF } from '../../../../ui-system';

@Component({
  selector: 'app-case-details-modal',
  standalone: true,
  imports: [CommonModule, TranslatePipe ,UtcToLocalDatePipe ],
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

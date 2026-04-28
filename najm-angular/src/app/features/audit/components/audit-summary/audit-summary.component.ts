import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';

import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { AuditSummaryData, AuditTimelineResponseDto } from '../../utils/audit.util';

@Component({
  selector: 'app-audit-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DatePipe, TranslatePipe],
  templateUrl: './audit-summary.component.html',
})
export class AuditSummaryComponent {
  summary       = input<AuditSummaryData | null>(null);
  result        = input<AuditTimelineResponseDto | undefined>(undefined);
  filteredCount = input(0);
  loading       = input(false);
  isRtl         = input(false);
}

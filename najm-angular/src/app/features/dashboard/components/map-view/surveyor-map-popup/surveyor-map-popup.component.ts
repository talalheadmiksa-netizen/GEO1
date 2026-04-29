import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Surveyor, CaseStatusEnum, UIHelper, TranslatePipe } from '../../../../../shared';
import { LanguageService } from '../../../../../core';
import { SurveyorTableRow } from '../map-view.component';

@Component({
  selector: 'app-surveyor-map-popup',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './surveyor-map-popup.component.html',
})
export class SurveyorMapPopupComponent {
  @Input({ required: true }) selectedSurveyor!: Surveyor;
  @Input({ required: true }) surveyorTableData!: SurveyorTableRow[];

  readonly ls = inject(LanguageService);
  readonly CaseStatusEnum = CaseStatusEnum;
  readonly UIHelper = UIHelper;

  headerColor(): string {
    const colors: Record<number, string> = { 1: '#16a34a', 2: '#dc2626', 3: '#d97706' };
    return colors[this.selectedSurveyor.status] ?? '#6b7280';
  }

  trackByCaseNumber(_: number, item: { caseNumber: string }): string {
    return item.caseNumber;
  }
}

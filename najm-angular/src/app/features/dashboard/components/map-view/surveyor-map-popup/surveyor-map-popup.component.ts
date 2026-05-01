import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Surveyor, CaseStatusEnum, UIHelper, TranslatePipe, UtcToLocalDatePipe } from '../../../../../shared';
import { SurveyorTableRow } from '../map-view.component';
import { LanguageService } from '../../../../../core';

@Component({
  selector: 'app-surveyor-map-popup',
  standalone: true,
  imports: [CommonModule, TranslatePipe , UtcToLocalDatePipe],
  templateUrl: './surveyor-map-popup.component.html',
})
export class SurveyorMapPopupComponent {
  @Input({ required: true }) selectedSurveyor!: Surveyor;
  @Input({ required: true }) surveyorTableData!: SurveyorTableRow[];
  @Output() caseClick = new EventEmitter<SurveyorTableRow>();

  readonly ls = inject(LanguageService);
  readonly CaseStatusEnum = CaseStatusEnum;
  readonly UIHelper = UIHelper;

  get cityName(): string {
    return (this.ls.isRtl ? this.selectedSurveyor.cityNameAr : this.selectedSurveyor.cityNameEn) ?? '';
  }

  get zoneName(): string {
    return (this.ls.isRtl ? this.selectedSurveyor.zoneNameAr : this.selectedSurveyor.zoneNameEn) ?? '';
  }

  headerColor(): string {
    const colors: Record<number, string> = { 1: '#16a34a', 2: '#dc2626', 3: '#d97706' };
    return colors[this.selectedSurveyor.status] ?? '#6b7280';
  }

  trackByCaseNumber(_: number, item: { caseNumber: string }): string {
    return item.caseNumber;
  }
}

import { Component, inject, OnInit, TemplateRef, ViewChild } from '@angular/core';

import { NgClass, NgIf } from '@angular/common';

import { LanguageService } from '../../../../core';
import { AssignStatus, TranslatePipe, UIHelper } from '../../../../shared';
import {
  MODAL_DATA,
  MODAL_REF,
  ToastService,
  SharedTableComponent,
  TableColumn,
} from '../../../../ui-system';
import { CasesService } from '../../../cases/services/cases.service';
import { AvailableSurveyor } from '../../models/available-surveyor.mode';
import { SurveyorsService } from '../../services/surveyors.service';
import { AVAILABLE_SURVEYORS_COLUMNS } from '../../table-config/surveyors.column';

@Component({
  selector: 'app-available-surveyors',
  standalone: true,
  imports: [SharedTableComponent, NgClass, NgIf, TranslatePipe],
  templateUrl: './available-surveyors.component.html',
})
export class AvailableSurveyorsComponent implements OnInit {
  private caseServices: CasesService = inject(CasesService);
  private surveyorsService: SurveyorsService = inject(SurveyorsService);
  private readonly toast = inject(ToastService);
  private readonly ls = inject(LanguageService);
  public loadingRows: Record<string, boolean> = {};

  readonly UIHelper = UIHelper;
  @ViewChild('actionsTpl', { static: true }) actionsTpl!: TemplateRef<unknown>;
  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<unknown>;

  data = inject(MODAL_DATA);
  modalRef = inject(MODAL_REF);
  public isAssigned = false;
  availableSurveyors: AvailableSurveyor[] = [];
  private caseId: string = this.data.selectedCase.id;
  public disabled = false;
  public loading = true;
  AssignStatus = AssignStatus;
  private readonly surveyorServices = inject(SurveyorsService);
  surveyors: AvailableSurveyor[] = [];
  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.getAvailableSurveyors();
    this.columns = AVAILABLE_SURVEYORS_COLUMNS(this.statusTpl, this.actionsTpl);
    this.isAssigned = this.data.assigned === this.AssignStatus.Assign ? true : false;
  }

  private getAvailableSurveyors() {
    this.surveyorServices.getAvailableSurveyors(this.caseId).subscribe({
      next: (res) => {
        const currentSurveyorId = this.data.selectedCase.assignedSurveyorId;
        this.surveyors = currentSurveyorId
          ? res.filter((s) => s.surveyorId !== currentSurveyorId)
          : res;
      },
      error: () => {
        this.loading = false;
      },
      complete: () => {
        this.loading = false;
      },
    });
  }

  public assignToCase(row: AvailableSurveyor) {
    this.loadingRows[row.surveyorId] = true;
    this.disabled = true;
    const selectedSurveyor = row;
    const api$ = this.caseServices.assignCase({
      caseId: this.caseId,
      surveyorId: selectedSurveyor.surveyorId,
    });

    api$.subscribe({
      next: () => {
        this.disabled = true;
        const msgKey = this.isAssigned ? 'toast.caseAssigned' : 'toast.caseReassigned';
        const titleKey = this.isAssigned ? 'toast.assigned' : 'toast.reassigned';
        const msg = this.ls.instant(msgKey).replace('{name}', selectedSurveyor.surveyorName);
        this.toast.success(msg, this.ls.instant(titleKey));
        this.modalRef.close({
          surveyorName: selectedSurveyor.surveyorName,
          surveyorId: selectedSurveyor.surveyorId,
        });
      },
      error: (err: { error?: { message?: string } }) => {
        this.disabled = false;
        this.loadingRows[row.surveyorId] = false;
        this.toast.error(
          err?.error?.message ?? this.ls.instant('toast.assignFailed'),
          this.ls.instant('toast.assignFailedTitle'),
        );
      },
      complete: () => {
        this.loadingRows[row.surveyorId] = false;
      },
    });
  }
}

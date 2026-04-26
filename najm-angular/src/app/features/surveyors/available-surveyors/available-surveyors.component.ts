import {
  Component,
  inject,
  OnInit,
  TemplateRef,
  ViewChild,
} from "@angular/core";
import {
  SharedTableComponent,
  TableColumn,
} from "../../../ui-system/shared-table.component";
import { AVAILABLE_SURVEYORS_COLUMNS } from "../surveyors.column";
import { NgClass, NgIf } from "@angular/common";
import { MODAL_DATA, MODAL_REF } from "../../../ui-system/model/modal.tokens";
import { ApiService } from "../../../core/api.service";
import { Surveyor } from "../../../models/domain.models";
import { UIHelper } from "../../../shared/ui-helpers/uiHelpers";
import { AssignStatus } from "../../../shared/constants/case-status.map";
import { CasesService } from "../../cases/services/cases.service";
import { SurveyorsService } from "../services/surveyors.service";
import { AvailableSurveyor } from "../models/available-surveyor.mode";
import { getSurveyorStatusClasses } from "../../../shared/constants/surveyor-status.map";
import { ToastService } from "../../../ui-system/toast/toast.service";
import { LanguageService } from "../../../core/language.service";
import { TranslatePipe } from "../../../shared/pipes/translate.pipe";

@Component({
  selector: "app-available-surveyors",
  standalone: true,
  imports: [SharedTableComponent, NgClass, NgIf, TranslatePipe],
  templateUrl: "./available-surveyors.component.html",
  styleUrl: "./available-surveyors.component.css",
})
export class AvailableSurveyorsComponent implements OnInit {
  private caseServices: CasesService = inject(CasesService);
  private surveyorsService: SurveyorsService = inject(SurveyorsService);
  private readonly toast = inject(ToastService);
  private readonly ls = inject(LanguageService);
  public loadingRows: { [key: string]: boolean } = {};

  UIHelper = UIHelper;
  @ViewChild("actionsTpl", { static: true }) actionsTpl!: TemplateRef<any>;
  @ViewChild("statusTpl", { static: true }) statusTpl!: TemplateRef<any>;

  data = inject(MODAL_DATA);
  modalRef = inject(MODAL_REF);
  public isAssigned: boolean = false;
  availableSurveyors: AvailableSurveyor[] = [];
  private caseId: string = this.data.selectedCase.id;
  public disabled: boolean = false;
  public loading = true;
  AssignStatus = AssignStatus;
  private readonly apiService = inject(ApiService);
  surveyors: AvailableSurveyor[] = [];
  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.getAvailableSurveyors();
    this.columns = AVAILABLE_SURVEYORS_COLUMNS(this.statusTpl, this.actionsTpl);
    this.isAssigned = this.data.assigned === this.AssignStatus.Assign ? true : false;
  }

  private getAvailableSurveyors() {
    this.apiService.getAvailableSurveyors(this.caseId).subscribe({
      next: (res) => {
        const currentSurveyorId = this.data.selectedCase.assignedSurveyorId;
        this.surveyors = currentSurveyorId
          ? res.filter((s) => s.surveyorId !== currentSurveyorId)
          : res;
      },
      error: () => { this.loading = false; },
      complete: () => { this.loading = false; },
    });
  }

  public assignToCase(row: any) {
    this.loadingRows[row.surveyorId] = true;
    this.disabled = true;
    const selectedSurveyor = row;
    const api$ = this.caseServices.assignCase({ caseId: this.caseId, surveyorId: selectedSurveyor.surveyorId, })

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
      error: (err: any) => {
        this.disabled = false;
        this.loadingRows[row.surveyorId] = false;
        this.toast.error(
          err?.error?.message ?? this.ls.instant('toast.assignFailed'),
          this.ls.instant('toast.assignFailedTitle')
        );
      },
      complete: () => {
        this.loadingRows[row.surveyorId] = false;
      },
    });
  }

  getText(status: number): string {
    const keys: Record<number, string> = {
      1: 'surveyors.statusActive',
      2: 'surveyors.statusOffline',
      3: 'surveyors.statusOnBreak',
    };
    return this.ls.instant(keys[status] ?? 'surveyors.statusOffline');
  }

  getClass(status: number) {
    return getSurveyorStatusClasses(status);
  }
}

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
import {
  getSurveyorStatusClasses,
  getSurveyorStatusText,
} from "../../../shared/constants/surveyor-status.map";

@Component({
  selector: "app-available-surveyors",
  standalone: true,
  imports: [SharedTableComponent, NgClass, NgIf],
  templateUrl: "./available-surveyors.component.html",
  styleUrl: "./available-surveyors.component.css",
})
export class AvailableSurveyorsComponent implements OnInit {
  private caseServices: CasesService = inject(CasesService);
  private surveyorsService: SurveyorsService = inject(SurveyorsService);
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
  AssignStatus = AssignStatus;
  private readonly apiService = inject(ApiService);
  surveyors: AvailableSurveyor[] = [];
  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.getAvailableSurveyors();

    this.columns = AVAILABLE_SURVEYORS_COLUMNS(this.statusTpl, this.actionsTpl);

    this.isAssigned =
      this.data.assigned === this.AssignStatus.Assign ? true : false;
  }

  private getAvailableSurveyors() {
    this.apiService.getAvailableSurveyors(this.caseId).subscribe((res) => {
      const currentSurveyorId = this.data.selectedCase.assignedSurveyorId;
      this.surveyors = currentSurveyorId
        ? res.filter((s) => s.surveyorId !== currentSurveyorId)
        : res;
    });
  }

  public assignToCase(row: any) {
    this.loadingRows[row.surveyorId] = true;
    this.disabled = true;
    const selectedSurveyor = row;
    const payload = {
      caseId: this.caseId,
      surveyorId: selectedSurveyor.surveyorId,
      newSurveyorId: selectedSurveyor.surveyorId,
    };
    const api$ = this.isAssigned
      ? this.caseServices.reAssignCase(payload)
      : this.caseServices.assignCase({
          caseId: this.caseId,
          surveyorId: selectedSurveyor.surveyorId,
        });

    api$.subscribe({
      next: (result: any) => {
        this.disabled = true;
        this.modalRef.close({
          surveyorName: selectedSurveyor.surveyorName,
          surveyorId: selectedSurveyor.surveyorId,
        });
      },
      error: (error: Error) => {
        this.disabled = false;
        console.error(error.message);
      },
      complete: () => {
        this.loadingRows[row.surveyorId] = false;
      },
    });
  }

  getText(status: number) {
    return getSurveyorStatusText(status);
  }

  getClass(status: number) {
    return getSurveyorStatusClasses(status);
  }
}

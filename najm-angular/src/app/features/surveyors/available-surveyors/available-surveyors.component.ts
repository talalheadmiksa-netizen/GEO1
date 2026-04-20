import { Component, inject, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { SharedTableComponent, TableColumn, } from "../../../ui-system/shared-table.component";
import { AVAILABLE_SURVEYORS_COLUMNS, } from "../surveyors.column";
import { NgClass } from "@angular/common";
import { MODAL_DATA, MODAL_REF } from "../../../ui-system/model/modal.tokens";
import { ApiService } from "../../../core/api.service";
import { Surveyor } from "../../../models/domain.models";
import { UIHelper } from '../../../shared/ui-helpers/uiHelpers';
@Component({
  selector: "app-available-surveyors",
  standalone: true,
  imports: [SharedTableComponent, NgClass],
  templateUrl: "./available-surveyors.component.html",
  styleUrl: "./available-surveyors.component.css",
})
export class AvailableSurveyorsComponent implements OnInit {
  UIHelper = UIHelper;
  @ViewChild("actionsTpl", { static: true }) actionsTpl!: TemplateRef<any>;
  @ViewChild("statusTpl", { static: true }) statusTpl!: TemplateRef<any>;
  private readonly apiService = inject(ApiService);
  surveyors: Surveyor[] = [];
  data = inject(MODAL_DATA);
  modalRef = inject(MODAL_REF);
  private caseId: string = this.data.selectedCase.id;
  public disabled: boolean = false;
  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.columns = AVAILABLE_SURVEYORS_COLUMNS(this.statusTpl, this.actionsTpl);
    this.apiService.getAvailableSurveyors(this.caseId).subscribe(res => {
      this.surveyors = res;
    });
    console.log(this.data)
  }

  public assignToCase(row: any) {
    debugger;
    const selectedSurveyor = row;
    console.log(this.caseId, selectedSurveyor.surveyorId)
    this.apiService.assignCase({ caseId: this.caseId, newSurveyorId: selectedSurveyor.surveyorId }).subscribe(res => {
      this.modalRef.close({
        surveyorName: selectedSurveyor.surveyorName,
        surveyorId: selectedSurveyor.surveyorId
      });
    });
  }

}

import { Component, inject, OnInit, TemplateRef, ViewChild } from "@angular/core";
import {
  SharedTableComponent,
  TableColumn,
} from "../../../ui-system/shared-table.component";
import {
  AVAILABLE_SURVEYORS_COLUMNS,
  SURVEYORS_COLUMNS,
} from "../surveyors.column";
import { NgClass } from "@angular/common";
import { MODAL_DATA, MODAL_REF } from "../../../ui-system/model/modal.tokens";

@Component({
  selector: "app-available-surveyors",
  standalone: true,
  imports: [SharedTableComponent, NgClass],
  templateUrl: "./available-surveyors.component.html",
  styleUrl: "./available-surveyors.component.css",
})
export class AvailableSurveyorsComponent implements OnInit {
  @ViewChild("actionsTpl", { static: true }) actionsTpl!: TemplateRef<any>;
  @ViewChild("statusTpl", { static: true }) statusTpl!: TemplateRef<any>;

   data = inject(MODAL_DATA);
   modalRef = inject(MODAL_REF);

   private caseId: number = this.data.selectedCase.id;
   public disabled:boolean = false;

  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.columns = AVAILABLE_SURVEYORS_COLUMNS(this.statusTpl, this.actionsTpl);
    console.log(this.data)
  }

  public assignToCase(row: any) {
    // should here disable the button once when click on it util response return from backend
    // this.disabled = true;
    const selectedSurveyor = row;
    // those values for assign/reassign: 
    console.log(this.caseId , selectedSurveyor.id)
     this.modalRef.close({
      surveyorName: selectedSurveyor.name,
      surveyorId: selectedSurveyor.id
    });

  }


 

  surveyors1 = [
    {
    id:1,
      name: "Mohammad",
      status: 1,
      casesNo: 25,
      distance: "1 km",
    },
    {
      id:2,
      name: "Ahmad",
      status: 2,
      casesNo: 20,
      distance: "1 km",
    },
    {
      id:3,
      name: "Mahmoud",
      status: 3,
      casesNo: 20,
      distance: "1 km",
    },
    {
      id:4,
      name: "Mostafa",
      status: 2,
      casesNo: 2,
      distance: "1 km",
    },
    {
      id:5,
      name: "shahd",
      status: 1,
      casesNo: 20,
      distance: "1 km",
    },
  ];
}

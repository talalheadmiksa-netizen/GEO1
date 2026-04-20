import { Component, inject, Input, TemplateRef, ViewChild } from "@angular/core";
import { Component, EventEmitter, Input, Output, TemplateRef, ViewChild } from "@angular/core";
import { CommonModule } from "@angular/common";
import { Surveyor, SurveyorTypeEnum } from "../../models/domain.models";
import {
  SharedTableComponent,
  TableColumn,
} from "../../ui-system/shared-table.component";
import { SURVEYORS_COLUMNS } from "./surveyors.column";
import { UIHelper } from '../../shared/ui-helpers/uiHelpers';
import { StateFacade } from "../../core/state.facade";
import { SearchInputComponent } from "../../ui-system/search-input/search-input/search-input.component";
import { getSurveyorTypeClass } from "../../shared/constants/surveyor-status.map";
import { PagenationComponent } from "../../ui-system/pagenation/pagenation.component";

@Component({
  selector: "app-surveyors-tab",
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent],
  template: `
    <div class="p-4 card h-full">
      <div class="mb-3 flex items-center justify-between">
        <p  class="text-base font-extrabold ">
          Surveyors
        </p>
        <div>
          <app-search-input (search)="onSearch($event)"></app-search-input>
        </div>
      </div>

      <app-shared-table
        [data]="surveyors"
        [columns]="columns"
        [loading]="false"
      >
      </app-shared-table>
      <!-- <app-pagenation
      [currentPage]="page"
  [totalPages]="totalPages"
  (pageChange)="onPageChange($event)"
      ></app-pagenation> -->
    </div>

    <ng-template #statusTpl let-row>
      <div class="flex items-center gap-2">
 <p
  class="px-2 py-1 rounded-full text-xs"
  [ngClass]="UIHelper.getSurveryStatusClasses(row.status)">
  {{ UIHelper.getSurveryStatusText(row.status) }}
</p>
      </div>
    </ng-template>

    <ng-template #actionsTpl let-row>
      <div class="flex items-center gap-2">
        <!-- View Eye -->
        <button
          class="text-blue-600 hover:text-blue-800"
          (click)="openSurveyorsDetails(row)"
          title="View"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>

        <!-- Map Icon -->
        <button
          class="text-green-600 hover:text-green-800"
          (click)="viewInMap(row)"
          title="Show on map"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M21 10c0 6-9 13-9 13S3 16 3 10a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
        </button>
      </div>
    </ng-template>

    <ng-template #statusTpl let-row>
  <span [ngClass]="typeClassMap(row.vehicleType)">
{{ SurveyorTypeEnum[row.vehicleType] }}
  </span>
  
</ng-template>
  `,
})
export class SurveyorsTabComponent {
  UIHelper = UIHelper;
  @Input({ required: true }) surveyors: Surveyor[] = [];
  readonly state = inject(StateFacade);
    @Input({ required: true }) page: number = 1

      @Input({ required: true }) totalPages: number = 1;

  @Output() emitSearch = new EventEmitter()
    @Output() pageChangEmitter = new EventEmitter()


  @ViewChild("statusTpl", { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild("actionsTpl", { static: true }) actionsTpl!: TemplateRef<any>;
  @ViewChild("vehicleType", { static: true }) vehicleType!: TemplateRef<any>;

  public columns: TableColumn[] = [];

 
onPageChange(newPage: number) {
  this.page = newPage;
  this.pageChangEmitter.emit( this.page )
}

  typeClassMap = getSurveyorTypeClass;
SurveyorTypeEnum = SurveyorTypeEnum;
  public ngOnInit(): void {
    this.columns = SURVEYORS_COLUMNS(
      this.viewInMap.bind(this),
      this.statusTpl,
      this.actionsTpl,this.vehicleType
    );
  }


  public openSurveyorsDetails(row: any) { }

    viewInMap(row: any) {
        this.state.latLongCoordinate$.next({ lat: row.latitude, long: row.longitude });
    }

 public getSurveryStatusClasses(status: number): string {
    switch (status) {
      case 1:
        return 'bg-green-100 text-green-700';   // Registered
      case 2:
        return 'bg-blue-100 text-blue-700';    // Assigned
      case 3:
        return 'bg-yellow-100 text-yellow-700';// Arrived
      default:
        return 'bg-gray-50 text-gray-500';     // Unknown / default
    }
    }

    onSearch(value: string): void {
        this.emitSearch.emit(value)
    }
public getSurveryStatusText(status: number): string {
    switch (status) {
      case 1:
        return 'Active';
      case 2:
        return 'Offline';
      case 3:
        return 'OnBreak';
      default:
        return 'Unknown Status';
    }
  //     name: "shahd",

  public openSurveyorsDetails(row: any) {}

  viewInMap(row: any) {}
  // ];

 public getSurveryStatusClasses(status: number): string {
    switch (status) {
      case 1:
        return 'bg-green-100 text-green-700';   // Registered
      case 2:
        return 'bg-blue-100 text-blue-700';    // Assigned
      case 3:
        return 'bg-yellow-100 text-yellow-700';// Arrived
      default:
        return 'bg-gray-50 text-gray-500';     // Unknown / default
    }
  }
public getSurveryStatusText(status: number): string {
    switch (status) {
      case 1:
        return 'Active';
      case 2:
        return 'Offline';
      case 3:
        return 'OnBreak';
      default:
        return 'Unknown Status';
    }
  }

  public openSurveyorsDetails(row: any) {}

  viewInMap(row: any) {}
}

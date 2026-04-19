import { Component, EventEmitter, Input, Output, TemplateRef, ViewChild } from "@angular/core";
import { CommonModule } from "@angular/common";
import { Surveyor } from "../../models/domain.models";
import {
  SharedTableComponent,
  TableColumn,
} from "../../ui-system/shared-table.component";
import { SURVEYORS_COLUMNS } from "./surveyors.column";
import { SearchInputComponent } from "../../ui-system/search-input/search-input/search-input.component";

@Component({
  selector: "app-surveyors-tab",
  standalone: true,
  imports: [CommonModule, SharedTableComponent , SearchInputComponent],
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
    </div>

    <ng-template #statusTpl let-row>
      <div class="flex items-center gap-2">
   <p
      class="px-2 py-1 rounded-full text-xs"
      ngClass="{{getSurveryStatusClasses( row.status)}}">
      {{ getSurveryStatusText(row.status)}}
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
  `,
})
export class SurveyorsTabComponent {
  @Input({ required: true }) surveyors: Surveyor[] = [];
  @Output() emitSearch = new EventEmitter()

  @ViewChild("statusTpl", { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild("actionsTpl", { static: true }) actionsTpl!: TemplateRef<any>;

  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.columns = SURVEYORS_COLUMNS(
      this.viewInMap.bind(this),
      this.statusTpl,
      this.actionsTpl,
    );
  }

  // surveyors1 = [
  //   {
  //     name: "Mohammad",
  //     status: "Closed",
  //     casesNo: 25,
  //     address: "AL-Reyad",
  //   },
  //   {
  //     name: "Ahmad",
  //     status: "Closed",
  //     casesNo: 20,
  //     address: "AL-Madena",
  //   },
  //   {
  //     name: "Mahmoud",
  //     status: "Open",
  //     casesNo: 20,
  //     address: "AL-Madena",
  //   },
  //   {
  //     name: "Mostafa",
  //     status: "Closed",
  //     casesNo: 20,
  //     address: "AL-Madena",
  //   },
  //   {
  //     name: "shahd",
  //     status: "Open",
  //     casesNo: 20,
  //     address: "AL-Madena",
  //   },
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

  onSearch(value: string): void {
  // this.filters.search = value;
  // this.loadSurveyors();

  this.emitSearch.emit(value)
}
}

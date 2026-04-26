import { Component, EventEmitter, inject, Input, Output, TemplateRef, ViewChild } from "@angular/core";
import { CommonModule, DatePipe } from "@angular/common";
import { Surveyor, SurveyorTypeEnum } from "../../models/domain.models";
import {
  SharedTableComponent,
  TableColumn,
} from "../../ui-system/shared-table.component";
import { SURVEYORS_COLUMNS } from "./surveyors.column";
import { UIHelper } from '../../shared/ui-helpers/uiHelpers';
import { StateFacade } from "../../core/state.facade";
import { SearchInputComponent } from "../../ui-system/search-input/search-input/search-input.component";
import { getSurveyorStatusText, getSurveyorTypeClass } from "../../shared/constants/surveyor-status.map";
import { PagenationComponent } from "../../ui-system/pagenation/pagenation.component";
import { ModelService } from "../../ui-system/model/model.service";
import { SurveyorDetailsModalComponent } from "./surveyor-details-modal/surveyor-details-modal.component";
import { SurveyorManagementPageComponent } from "./surveyor-management-page.component";
import { ExportService } from "../../core/export.service";

@Component({
  selector: "app-surveyors-tab",
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent],
  providers: [DatePipe],
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full">

      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-bold text-gray-800">Surveyors</h3>
          <span *ngIf="!loading" class="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
            {{ totalCount }}
          </span>
          <span *ngIf="loading" class="w-8 h-5 bg-gray-200 animate-pulse rounded-full inline-block"></span>
        </div>
       <div class="flex items-center gap-2">
  <button
    (click)="openCreateSurveyor()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold
           text-white bg-blue-500
           border border-blue-500 rounded-xl
           hover:bg-blue-600
           transition shadow-sm">
    <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
    </svg>
    Create Surveyor
  </button>

  <button
    (click)="exportCsv()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium 
           text-emerald-600 bg-white 
           border border-emerald-200 rounded-xl 
           hover:bg-emerald-50 hover:border-emerald-300 
           transition shadow-sm">

    <!-- Icon -->
    <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4"
         fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"/>
    </svg>

    CSV
  </button>
 
  <button
    (click)="exportExcel()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium 
           text-emerald-600 bg-white 
           border border-emerald-200 rounded-xl 
           hover:bg-emerald-50 hover:border-emerald-300 
           transition shadow-sm">

    <!-- Same Icon -->
    <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4"
         fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
            d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"/>
    </svg>

    Excel
  </button> 

  <button
  (click)="exportPdf()"
  class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium 
         text-emerald-600 bg-white 
         border border-emerald-200 rounded-xl 
         hover:bg-emerald-50 hover:border-emerald-300 
         transition shadow-sm">

  <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4"
       fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"/>
  </svg>

  PDF
</button>

          <app-search-input (search)="onSearch($event)"></app-search-input>
        </div>
      </div>

      <div class="flex-1 overflow-auto p-2 scrollbar-thin scrollbar-thumb-[#22c55e] scrollbar-track-transparent"
           (scroll)="onScroll($event)">
        <app-shared-table
          [data]="displayedSurveyors"
          [columns]="columns"
          [loading]="loading">
        </app-shared-table>
      </div>

      <div *ngIf="showPagination" class="px-5 pb-3">
        <app-pagenation
          [currentPage]="page"
          [totalPages]="totalPages"
          [totalCount]="totalCount"
          [pageSize]="pageSize"
          (pageChange)="onPageChange($event)"
          (pageSizeChange)="onPageSizeChange($event)">
        </app-pagenation>
      </div>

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
          *ngIf="showMapAction"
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

    <ng-template #vehicleType let-row>
  <span class="px-2 py-1 rounded-full text-xs" [ngClass]="typeClassMap(row.vehicleType)">
    {{ SurveyorTypeEnum[row.vehicleType] }}
  </span>
</ng-template>
  `,
})
export class SurveyorsTabComponent {
  constructor(private exportService: ExportService, private datePipe: DatePipe) { }
  UIHelper = UIHelper;
  readonly state = inject(StateFacade);
  private readonly modal = inject(ModelService);

  private _surveyors: Surveyor[] = [];
  visibleCount = 10;
  private _scrollGuard = false;

  @Input({ required: true })
  set surveyors(value: Surveyor[]) {
    this._surveyors = value;
    if (this.infiniteScroll && value.length === 0) this.visibleCount = 10;
  }
  get surveyors(): Surveyor[] { return this._surveyors; }

  get displayedSurveyors(): Surveyor[] {
    return this.infiniteScroll ? this._surveyors.slice(0, this.visibleCount) : this._surveyors;
  }

  @Input() loading = false;
  @Input() page: number = 1;
  @Input() totalPages: number = 1;
  @Input() totalCount: number = 0;
  @Input() pageSize: number = 1;
  @Input() showPagination = true;
  @Input() clickableName = true;
  @Input() showMapAction = true;
  @Input() infiniteScroll = false;

  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChangEmitter = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();


  @ViewChild("statusTpl", { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild("actionsTpl", { static: true }) actionsTpl!: TemplateRef<any>;
  @ViewChild("vehicleType", { static: true }) vehicleType!: TemplateRef<any>;

  public columns: TableColumn[] = [];


  onPageChange(newPage: number) {
    this.page = newPage;
    this.pageChangEmitter.emit(this.page);
  }

  onPageSizeChange(size: number): void {
    this.pageSizeChange.emit(size);
  }

  typeClassMap = getSurveyorTypeClass;
  SurveyorTypeEnum = SurveyorTypeEnum;
  public ngOnInit(): void {
    this.columns = SURVEYORS_COLUMNS(
      this.viewInMap.bind(this),
      this.statusTpl,
      this.actionsTpl,
      this.vehicleType,
      this.clickableName
    );
  }

exportPdf(): void {
  const exportData = this._surveyors.map(x => ({
    'Surveyor Name': x.name || '—',
    'Status': getSurveyorStatusText(x.status),
    'Vehicle Type': SurveyorTypeEnum[x.vehicleType],
    'Assigned Cases': x.assignedCaseCount ?? 0,
    'City': x.cityNameEn || '—',
    'Zone': x.zoneNameEn || '—',
    'Sub Zone': x.subZoneNameEn || '—',
    'Latitude': x.latitude,
    'Longitude': x.longitude
  }));

  this.exportService.exportToPdf(
    exportData,
    'Surveyors-List',
    'Surveyors List'
  );
}

  exportExcel(): void {
    const exportData = this._surveyors.map(x => ({
      'Surveyor Name': x.name || '—',
      'Status': getSurveyorStatusText(x.status),
      'Vehicle Type': SurveyorTypeEnum[x.vehicleType],
      'Assigned Cases': x.assignedCaseCount ?? 0,
      'City': x.cityNameEn || '—',
      'Zone': x.zoneNameEn || '—',
      'Sub Zone': x.subZoneNameEn || '—',
      'Latitude': x.latitude,
      'Longitude': x.longitude,
      'Location': `https://www.google.com/maps?q=${x.latitude},${x.longitude}`

    }));
    this.exportService.exportToExcel(exportData, 'Surveyors-List');
  }

  exportCsv(): void {
    const exportData = this._surveyors.map(x => ({
      'Surveyor Name': x.name || '—',
      'Status': getSurveyorStatusText(x.status),
      'Vehicle Type': "",
      'Assigned Cases': x.assignedCaseCount ?? 0,
      'City': x.cityNameEn || '—',
      'Zone': x.zoneNameEn || '—',
      'Sub Zone': x.subZoneNameEn || '—',
      'Latitude': x.latitude,
      'Longitude': x.longitude,
      'Location': `https://www.google.com/maps?q=${x.latitude},${x.longitude}`
    }));

    this.exportService.exportToCsv(exportData, 'Surveyors-List');
  }

  public openCreateSurveyor(): void {
    const ref = this.modal.open({
      title: 'Create Surveyor',
      component: SurveyorManagementPageComponent,
      size: 'lg',
      data: null,
    });
    ref.result.then(result => {
      if (result) this.refresh.emit();
    });
  }

  public openSurveyorsDetails(row: Surveyor): void {
    this.modal.open({
      title: `Surveyor — ${row.name ?? ''}`,
      component: SurveyorDetailsModalComponent,
      size: 'lg',
      data: row,
    });
  }

  onScroll(event: Event): void {
    if (!this.infiniteScroll || this._scrollGuard) return;
    const el = event.target as HTMLElement;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) {
      const next = Math.min(this.visibleCount + 10, this._surveyors.length);
      if (next > this.visibleCount) {
        this._scrollGuard = true;
        this.visibleCount = next;
        setTimeout(() => { this._scrollGuard = false; }, 300);
      }
    }
  }

  viewInMap(row: any) {
    this.state.latLongCoordinate$.next({ selectedSurveyorId: row.id, lat: row.latitude, long: row.longitude });
    const mapElement = document.querySelector('app-map-view');
    if (mapElement) {
      mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }



  onSearch(value: string): void {
    if (this.infiniteScroll) this.visibleCount = 10;
    this.emitSearch.emit(value);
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

}

import { Component, EventEmitter, inject, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { CaseItem } from '../../models/domain.models';
import { SharedTableComponent, TableColumn } from '../../ui-system/shared-table.component';
import { CASES_COLUMNS } from './cases.column';
import { StateFacade } from '../../core/state.facade';
import { SearchInputComponent } from '../../ui-system/search-input/search-input/search-input.component';
import { PagenationComponent } from '../../ui-system/pagenation/pagenation.component';
import { UIHelper } from '../../shared/ui-helpers/uiHelpers';
import { ModelService } from '../../ui-system/model/model.service';
import { CaseDetailsModalComponent } from './case-details-modal/case-details-modal.component';
import { CaseManagementPageComponent } from './case-management-page.component';
import { ExportService } from '../../core/export.service';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent],
  providers: [DatePipe],
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full">

      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-bold text-gray-800">Cases</h3>
          <span *ngIf="!loading" class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
            {{ totalCount }}
          </span>
          <span *ngIf="loading" class="w-8 h-5 bg-gray-200 animate-pulse rounded-full inline-block"></span>
        </div>
       <div class="flex items-center gap-2">

  <button
    (click)="openCreateCase()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold
           text-white bg-emerald-500
           border border-emerald-500 rounded-xl
           hover:bg-emerald-600
           transition shadow-sm">
    <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
    </svg>
    Create Case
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
  
  <div class="w-52">
    <app-search-input (search)="onSearch($event)"></app-search-input>
  </div>

</div>
      </div>

      <div class="flex-1 overflow-auto p-2 scrollbar-thin scrollbar-thumb-[#22c55e] scrollbar-track-transparent"
           (scroll)="onScroll($event)">
        <app-shared-table
          [data]="displayedCases"
          [columns]="columns"
          [loading]="loading">
        </app-shared-table>
      </div>

      <div *ngIf="showPagination" class="px-5 pb-3">
        <app-pagenation
          [currentPage]="currentPage"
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
      ngClass="{{getCaseStatusClasses( row.status)}}">
      {{ UIHelper.getCaseStatusText(row.status)}}
    </p>
  </div>
</ng-template>


  <ng-template #typeTpl let-row>
  <div class="flex items-center gap-2">
    <p
      class="px-2 py-1 rounded-full text-xs"
      ngClass="{{getCaseStatusClasses(row.caseType)}}">
      {{ getCaseTypeText(row.caseType)}}
    </p>
  </div>
</ng-template>

<ng-template #actionsTpl let-row>
  <div class="flex items-center gap-2">
    <button
      class="text-blue-600 hover:text-blue-800"
      (click)="openCaseDetails(row)"
      title="View">
      <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5"
           viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    </button>
  </div>
</ng-template>

  `,
})
export class CasesTabComponent implements OnInit {

  constructor(private exportService: ExportService, private datePipe: DatePipe) { }

  readonly state = inject(StateFacade);
  private readonly modal = inject(ModelService);

  private _cases: CaseItem[] = [];
  visibleCount = 10;
  private _scrollGuard = false;

  @Input({ required: true })
  set cases(value: CaseItem[]) {
    this._cases = value;
    if (this.infiniteScroll && value.length === 0) this.visibleCount = 10;
  }
  get cases(): CaseItem[] { return this._cases; }

  get displayedCases(): CaseItem[] {
    return this.infiniteScroll ? this._cases.slice(0, this.visibleCount) : this._cases;
  }

  @Input() loading = false;
  @Input() currentPage: number = 1;
  @Input() totalPages: number = 1;
  @Input() totalCount: number = 0;
  @Input() pageSize: number = 1;
  @Input() showPagination = true;
  @Input() clickableCaseNumber = true;
  @Input() infiniteScroll = false;
  UIHelper = UIHelper;

  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();

  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild('typeTpl', { static: true }) typeTpl!: TemplateRef<any>;
  @ViewChild('actionsTpl', { static: true }) actionsTpl!: TemplateRef<any>;
  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.columns = CASES_COLUMNS(
      this.openCase.bind(this),
      this.statusTpl,
      this.typeTpl,
      this.clickableCaseNumber,
      this.actionsTpl
    );
  }

  exportPdf(): void {
  const exportData = this._cases.map(x => ({
    'Case Number': x.caseNumber,
    'Case Status': this.UIHelper.getCaseStatusText(x.status),
    'Case Type': this.getCaseTypeText(x.caseType),
    'City': x.cityNameEn || '—',
    'Zone': x.zoneNameEn || '—',
    'Sub Zone': x.subZoneNameEn || '—',
    'Assigned Surveyor': x.assignedSurveyorName || '—',
    'ETA Minutes': x.etaMinutes ?? '—',
    'Registered At': this.formatDate(x.registrationTimeUtc),
    'Assigned At': this.formatDate(x.assignmentTimeUtc),
    'Arrival At': this.formatDate(x.arrivalTimeUtc),
    'Closed At': this.formatDate(x.closedTimeUtc)
  }));

  this.exportService.exportToPdf(
    exportData,
    'Cases-List',
    'Cases List'
  );
}

  exportExcel(): void {
    const exportData = this._cases.map(x => ({
      "Case Number": x.caseNumber,
      "Case Status": this.UIHelper.getCaseStatusText(x.status),
      "Case Type": this.getCaseTypeText(x.caseType),
      "City": x.cityNameEn,
      "Zone": x.zoneNameEn,
      "Sub Zone": x.subZoneNameEn,
      "Assigned Surveyor": x.assignedSurveyorName || '—',
      "ETA Minutes": x.etaMinutes ?? '—',
      "Registered At": this.formatDate(x.registrationTimeUtc),
      "Assigned At": this.formatDate(x.assignmentTimeUtc),
      "Arrival At": this.formatDate(x.arrivalTimeUtc),
      "Closed At": this.formatDate(x.closedTimeUtc),
      'Location': `https://www.google.com/maps?q=${x.latitude},${x.longitude}`
    }));

    this.exportService.exportToExcel(exportData, 'Cases-List');
  }

  exportCsv(): void {
    const exportData = this._cases.map(x => ({
      "Case Number": x.caseNumber,
      "Case Status": this.UIHelper.getCaseStatusText(x.status),
      "Case Type": this.getCaseTypeText(x.caseType),
      "City": x.cityNameEn,
      "Zone": x.zoneNameEn,
      "Sub Zone": x.subZoneNameEn,
      "Assigned Surveyor": x.assignedSurveyorName || '—',
      "ETA Minutes": x.etaMinutes ?? '—',
      "Registered At": this.formatDate(x.registrationTimeUtc),
      "Assigned At": this.formatDate(x.assignmentTimeUtc),
      "Arrival At": this.formatDate(x.arrivalTimeUtc),
      "Closed At": this.formatDate(x.closedTimeUtc),
      'Location': `https://www.google.com/maps?q=${x.latitude},${x.longitude}`
    }));

    this.exportService.exportToCsv(exportData, 'Cases-List');
  }

  formatDate(date?: string | null): string {
    if (!date) return '—';

    return this.datePipe.transform(date, 'dd MMM yyyy HH:mm') || '—';
  }
  public getCaseTypeText(status: number): string {
    switch (status) {
      case 1:
        return 'Normal';
      case 2:
        return 'RMS';
      default:
        return 'Unknown';
    }
  }
  public getCaseStatusClasses(status: number): string {
    switch (status) {
      case 1:
        return 'bg-gray-100 text-black-700';   // Registered
      case 2:
        return 'bg-green-100 text-green-700';    // Assigned
      case 3:
        return 'bg-blue-100 text-blue-700';// Arrived
      case 4:
        return 'bg-red-100 text-red-700';    // Closed
      case 5:
        return 'bg-purple-100 text-purple-700';      // Rejected
      case 6:
        return 'bg-purple-100 text-purple-700';// Duplicate
      default:
        return 'bg-gray-50 text-gray-500';     // Unknown / default
    }
  }




  onSearch(value: string): void {
    if (this.infiniteScroll) this.visibleCount = 10;
    this.emitSearch.emit(value);
  }

  onPageChange(page: number): void {
    this.pageChange.emit(page);
  }

  onPageSizeChange(size: number): void {
    this.pageSizeChange.emit(size);
  }

  onScroll(event: Event): void {
    if (!this.infiniteScroll || this._scrollGuard) return;
    const el = event.target as HTMLElement;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) {
      const next = Math.min(this.visibleCount + 10, this._cases.length);
      if (next > this.visibleCount) {
        this._scrollGuard = true;
        this.visibleCount = next;
        setTimeout(() => { this._scrollGuard = false; }, 300);
      }
    }
  }

  public openCreateCase(): void {
    const ref = this.modal.open({
      title: 'Create Case',
      component: CaseManagementPageComponent,
      size: 'lg',
      data: null,
    });
    ref.result.then(result => {
      if (result) this.refresh.emit();
    });
  }

  public openCaseDetails(row: CaseItem): void {
    this.modal.open({
      title: `Case — ${row.caseNumber ?? ''}`,
      component: CaseDetailsModalComponent,
      size: 'lg',
      data: row,
    });
  }

  public openCase(row: CaseItem) {
    this.state.latLongCoordinate$.next({ selectedSurveyorId: row.assignedSurveyorId?.toString(), lat: row.latitude, long: row.longitude });
    const mapElement = document.querySelector('app-map-view');
    if (mapElement) {
      mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

}
import { Component, EventEmitter, inject, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { CaseItem, CaseStatusEnum } from '../../../models/domain.models';
import { SharedTableComponent, TableColumn } from '../../../ui-system/shared-table.component';
import { CASES_COLUMNS } from '../cases.column';
import { StateFacade } from '../../../core/state.facade';
import { SearchInputComponent } from '../../../ui-system/search-input/search-input/search-input.component';
import { PagenationComponent } from '../../../ui-system/pagenation/pagenation.component';
import { UIHelper } from '../../../shared/ui-helpers/uiHelpers';
import { ModelService } from '../../../ui-system/model/model.service';
import { CaseDetailsModalComponent } from './case-details-modal/case-details-modal.component';
import { CaseManagementPageComponent } from './case-management-page.component';
import { ExportService } from '../../../core/export.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../core/language.service';
import { AssignStatus } from '../../../shared/constants/case-status.map';
import { AvailableSurveyorsComponent } from '../../surveyors/available-surveyors/available-surveyors.component';
import { AuthService } from '../../../core/auth.service';
import { HighlightTextPipe } from '../../../shared/pipes/highlight-text.pipe';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent, TranslatePipe, HighlightTextPipe],
  providers: [DatePipe],
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full">

      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-bold text-gray-800">{{ 'cases.title' | translate }}</h3>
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
    <img src="assets/icons/plus-white.svg" class="w-4 h-4" alt="" />
    {{ 'cases.create' | translate }}
  </button>

  <button
    (click)="exportCsv()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium 
           text-emerald-600 bg-white 
           border border-emerald-200 rounded-xl 
           hover:bg-emerald-50 hover:border-emerald-300 
           transition shadow-sm">

    <img src="assets/icons/download.svg" class="w-4 h-4" alt="" />
    {{ 'common.csv' | translate }}
  </button>

  <button
    (click)="exportExcel()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
           text-emerald-600 bg-white
           border border-emerald-200 rounded-xl
           hover:bg-emerald-50 hover:border-emerald-300
           transition shadow-sm">
    <img src="assets/icons/download.svg" class="w-4 h-4" alt="" />
    {{ 'common.excel' | translate }}
  </button>

  <button
    (click)="exportPdf()"
    class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
           text-emerald-600 bg-white
           border border-emerald-200 rounded-xl
           hover:bg-emerald-50 hover:border-emerald-300
           transition shadow-sm">
    <img src="assets/icons/download.svg" class="w-4 h-4" alt="" />
    {{ 'common.pdf' | translate }}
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
          [loading]="loading"
          [highlightQuery]="highlightQuery">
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

    <ng-template #statusTpl let-row let-highlightQuery="highlightQuery">
  <div class="flex items-center gap-2">
    <p class="px-2 py-1 rounded-full text-xs" [ngClass]="getCaseStatusClasses(row.status)"
       [innerHTML]="getCaseStatusText(row.status) | highlightText: highlightQuery">
    </p>
  </div>
</ng-template>


  <ng-template #typeTpl let-row let-highlightQuery="highlightQuery">
  <div class="flex items-center gap-2">
    <p
      class="px-2 py-1 rounded-full text-xs"
      ngClass="{{getCaseStatusClasses(row.caseType)}}"
      [innerHTML]="getCaseTypeText(row.caseType) | highlightText: highlightQuery">
    </p>
  </div>
</ng-template>

<ng-template #actionsTpl let-row>
  <div class="flex items-center gap-2">
    <button
      class="hover:opacity-75 transition-opacity"
      (click)="openCaseDetails(row)"
      title="View">
      <img src="assets/icons/eye.svg" class="w-5 h-5" alt="View" />
    </button>
    <button *ngIf="isAdmin()"
      class="hover:opacity-75 transition-opacity"
      (click)="openEditCase(row)"
      title="Edit">
      <img src="assets/icons/edit.svg" class="w-5 h-5" alt="Edit" />
    </button>
    <button
      *ngIf="isAdmin() && (row.status === 1 || row.status === 2)"
      class="hover:opacity-75 transition-opacity"
      (click)="openAssignCase(row)"
      [title]="row.status === 2 ? ('map.reassign' | translate) : ('map.assign' | translate)">
      <img src="assets/icons/user.svg" class="w-5 h-5" alt="Assign" />
    </button>
  </div>
</ng-template>

  `,
})
export class CasesTabComponent implements OnInit {

  constructor(private exportService: ExportService, private datePipe: DatePipe) { }
  private readonly auth = inject(AuthService);
  readonly state = inject(StateFacade);
  private readonly modal = inject(ModelService);
  readonly ls = inject(LanguageService);
  isAdmin(): boolean {
    return this.auth.isAdmin();
  }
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
  @Input() highlightQuery = '';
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
  public getCaseTypeText(type: number): string {
    const keys: Record<number, string> = { 1: 'cases.typeNormal', 2: 'cases.typeRMS' };
    return this.ls.instant(keys[type] ?? 'cases.typeUnknown');
  }

  public getCaseStatusText(status: number): string {
    const keys: Record<number, string> = {
      1: 'cases.statusRegistered',
      2: 'cases.statusAssigned',
      3: 'cases.statusArrived',
      4: 'cases.statusClosed',
      5: 'cases.statusRejected',
      6: 'cases.statusDuplicate',
    };
    return this.ls.instant(keys[status] ?? 'cases.statusRegistered');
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

  public openEditCase(row: CaseItem): void {
    const ref = this.modal.open({
      title: `${this.ls.instant('cases.edit')} — ${row.caseNumber ?? ''}`,
      component: CaseManagementPageComponent,
      size: 'xl',
      data: { id: row.id },
    });
    ref.result.then(result => {
      if (!result) return;
      if (result.id) {
        this._cases = this._cases.map((c: CaseItem) =>
          c.id === result.id ? { ...c, ...result } : c
        );
        const stateUpdated = this.state.cases$.value.map((c: CaseItem) =>
          c.id === result.id ? { ...c, ...result } : c
        );
        this.state.cases$.next(stateUpdated);
      } else {
        this.refresh.emit();
      }
    });
  }

  public openCreateCase(): void {
    const ref = this.modal.open({
      title: this.ls.instant('cases.create'),
      component: CaseManagementPageComponent,
      size: 'xl',
      data: null,
    });
    ref.result.then(result => {
      if (result) this.refresh.emit();
    });
  }

  public openCaseDetails(row: CaseItem): void {
    this.modal.open({
      title: `${this.ls.instant('cases.case')} — ${row.caseNumber ?? ''}`,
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

  public openAssignCase(row: CaseItem): void {
    const isAssigned = row.status === CaseStatusEnum.Assigned;
    const assignStatus = isAssigned ? AssignStatus.ReAssign : AssignStatus.Assign;
    const titleKey = isAssigned ? 'map.reassignTitle' : 'map.assignTitle';
    const title = `${this.ls.instant(titleKey)} ${row.caseNumber}`;

    const ref = this.modal.open({
      title,
      component: AvailableSurveyorsComponent,
      size: 'xl',
      data: { selectedCase: row, assigned: assignStatus },
    });

    ref.result.then(result => {
      if (!result) return;
      const updated: CaseItem = {
        ...row,
        status: CaseStatusEnum.Assigned,
        assignedSurveyorId: result.surveyorId,
        assignedSurveyorName: result.surveyorName,
      };
      this._cases = this._cases.map(c => c.id === row.id ? updated : c);
      this.state.cases$.next(
        this.state.cases$.value.map((c: CaseItem) => c.id === row.id ? updated : c)
      );
    });
  }

}

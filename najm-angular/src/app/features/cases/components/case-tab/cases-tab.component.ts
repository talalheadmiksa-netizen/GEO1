import { Component, EventEmitter, inject, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { CaseItem, CaseStatusEnum } from '../../../../shared/models/domain.models';
import { SharedTableComponent, TableColumn } from '../../../../ui-system/shared-table.component';
import { StateFacade } from '../../../../core/state.facade';
import { SearchInputComponent } from '../../../../ui-system/search-input/search-input/search-input.component';
import { PagenationComponent } from '../../../../ui-system/pagenation/pagenation.component';
import { UIHelper } from '../../../../shared/ui-helpers/uiHelpers';
import { ModelService } from '../../../../ui-system/model/model.service';
import { CaseDetailsModalComponent } from '../case-details-modal/case-details-modal.component';
import { ExportService } from '../../../../core/export.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../../core/language.service';
import { AssignStatus } from '../../../../shared/constants/case-status.map';
import { AuthService } from '../../../../core/auth.service';
import { HighlightTextPipe } from '../../../../shared/pipes/highlight-text.pipe';
import { AvailableSurveyorsComponent } from '../../../surveyors/components/available-surveyors/available-surveyors.component';
import { CASES_COLUMNS } from '../../table-config/cases.column';
import { CaseManagementPageComponent } from '../case-managment-page/case-management-page.component';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent, TranslatePipe, HighlightTextPipe],
  providers: [DatePipe],
  templateUrl: './cases-tab.component.html',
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

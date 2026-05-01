import { CommonModule, DatePipe } from '@angular/common';
import {
  Component,
  OnInit,
  inject,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  TemplateRef,
  HostListener,
  ElementRef,
} from '@angular/core';
import { StateFacade, LanguageService, ExportService } from '../../../../core';
import {
  TranslatePipe,
  HighlightTextPipe,
  CaseItem,
  UIHelper,
  CaseStatusEnum,
  AssignStatus,
} from '../../../../shared';
import {
  SharedTableComponent,
  SearchInputComponent,
  PagenationComponent,
  ModelService,
  TableColumn,
} from '../../../../ui-system';
import { AuthService } from '../../../auth/services/auth.service';
import { AvailableSurveyorsComponent } from '../../../surveyors';
import { CASES_COLUMNS } from '../../table-config/cases.column';
import { CaseDetailsModalComponent } from '../case-details-modal/case-details-modal.component';
import { CaseManagementPageComponent } from '../case-managment-page/case-management-page.component';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [
    CommonModule,
    SharedTableComponent,
    SearchInputComponent,
    PagenationComponent,
    TranslatePipe,
    HighlightTextPipe,
  ],
  providers: [DatePipe],
  templateUrl: './cases-tab.component.html',
})
export class CasesTabComponent implements OnInit {
  private readonly auth = inject(AuthService);
  readonly state = inject(StateFacade);
  private readonly modal = inject(ModelService);
  readonly ls = inject(LanguageService);
  private exportService: ExportService = inject(ExportService);
  private datePipe: DatePipe = inject(DatePipe);
  private readonly el = inject(ElementRef);

  exportDropdownOpen = false;

  toggleExportDropdown(event: MouseEvent): void {
    event.stopPropagation();
    this.exportDropdownOpen = !this.exportDropdownOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (!this.el.nativeElement.contains(e.target)) {
      this.exportDropdownOpen = false;
    }
  }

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
  get cases(): CaseItem[] {
    return this._cases;
  }

  get displayedCases(): CaseItem[] {
    return this.infiniteScroll ? this._cases.slice(0, this.visibleCount) : this._cases;
  }

  @Input() loading = false;
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Input() totalCount = 0;
  @Input() pageSize = 1;
  @Input() showPagination = true;
  @Input() clickableCaseNumber = true;
  @Input() infiniteScroll = false;
  @Input() highlightQuery = '';
  readonly UIHelper = UIHelper;

  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();

  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<unknown>;
  @ViewChild('typeTpl', { static: true }) typeTpl!: TemplateRef<unknown>;
  @ViewChild('actionsTpl', { static: true }) actionsTpl!: TemplateRef<unknown>;
  public columns: TableColumn[] = [];

  public ngOnInit(): void {
    this.columns = CASES_COLUMNS(
      this.openCase.bind(this),
      this.statusTpl,
      this.typeTpl,
      this.clickableCaseNumber,
      this.actionsTpl,
    );
  }

  exportPdf(): void {
    const exportData = this._cases.map((x) => ({
      'Case Number': x.caseNumber,
      'Case Status': UIHelper.getCaseStatusText(x.status),
      'Case Type': UIHelper.getCaseTypeText(x.caseType),
      City: x.cityNameEn || '—',
      Zone: x.zoneNameEn || '—',
      'Sub Zone': x.subZoneNameEn || '—',
      'Assigned Surveyor': x.assignedSurveyorName || '—',
      'ETA Minutes': x.etaMinutes ?? '—',
      'Registered At': this.formatDate(x.registrationTimeUtc),
      'Assigned At': this.formatDate(x.assignmentTimeUtc),
      'Arrival At': this.formatDate(x.arrivalTimeUtc),
      'Closed At': this.formatDate(x.closedTimeUtc),
    }));

    this.exportService.exportToPdf(exportData, 'Cases-List', 'Cases List');
  }

  exportExcel(): void {
    const exportData = this._cases.map((x) => ({
      'Case Number': x.caseNumber,
      'Case Status': UIHelper.getCaseStatusText(x.status),
      'Case Type': UIHelper.getCaseTypeText(x.caseType),
      City: x.cityNameEn,
      Zone: x.zoneNameEn,
      'Sub Zone': x.subZoneNameEn,
      'Assigned Surveyor': x.assignedSurveyorName || '—',
      'ETA Minutes': x.etaMinutes ?? '—',
      'Registered At': this.formatDate(x.registrationTimeUtc),
      'Assigned At': this.formatDate(x.assignmentTimeUtc),
      'Arrival At': this.formatDate(x.arrivalTimeUtc),
      'Closed At': this.formatDate(x.closedTimeUtc),
      Location: `https://www.google.com/maps?q=${x.latitude},${x.longitude}`,
    }));

    this.exportService.exportToExcel(exportData, 'Cases-List');
  }

  exportCsv(): void {
    const exportData = this._cases.map((x) => ({
      'Case Number': x.caseNumber,
      'Case Status': UIHelper.getCaseStatusText(x.status),
      'Case Type': UIHelper.getCaseTypeText(x.caseType),
      City: x.cityNameEn,
      Zone: x.zoneNameEn,
      'Sub Zone': x.subZoneNameEn,
      'Assigned Surveyor': x.assignedSurveyorName || '—',
      'ETA Minutes': x.etaMinutes ?? '—',
      'Registered At': this.formatDate(x.registrationTimeUtc),
      'Assigned At': this.formatDate(x.assignmentTimeUtc),
      'Arrival At': this.formatDate(x.arrivalTimeUtc),
      'Closed At': this.formatDate(x.closedTimeUtc),
      Location: `https://www.google.com/maps?q=${x.latitude},${x.longitude}`,
    }));

    this.exportService.exportToCsv(exportData, 'Cases-List');
  }

  formatDate(date?: string | null): string {
    if (!date) return '—';
if (typeof date !== 'string') return '';

const utcDate = new Date(date.includes('Z') ? date : date + 'Z');
    return this.datePipe.transform(utcDate, 'dd MMM yyyy HH:mm') || '—';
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
        setTimeout(() => {
          this._scrollGuard = false;
        }, 300);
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
    ref.result.then((result) => {
      if (!result) return;
      if (result.id) {
        this._cases = this._cases.map((c: CaseItem) =>
          c.id === result.id ? { ...c, ...result } : c,
        );
        const stateUpdated = this.state.cases$.value.map((c: CaseItem) =>
          c.id === result.id ? { ...c, ...result } : c,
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
    ref.result.then((result) => {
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
    this.state.latLongCoordinate$.next({
      selectedSurveyorId: row.assignedSurveyorId?.toString(),
      selectedCaseId: row.id,
      lat: row.latitude,
      long: row.longitude,
    });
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

    ref.result.then((result) => {
      if (!result) return;
      const updated: CaseItem = {
        ...row,
        status: CaseStatusEnum.Assigned,
        assignedSurveyorId: result.surveyorId,
        assignedSurveyorName: result.surveyorName,
      };
      this._cases = this._cases.map((c) => (c.id === row.id ? updated : c));
      this.state.cases$.next(
        this.state.cases$.value.map((c: CaseItem) => (c.id === row.id ? updated : c)),
      );
    });
  }
}

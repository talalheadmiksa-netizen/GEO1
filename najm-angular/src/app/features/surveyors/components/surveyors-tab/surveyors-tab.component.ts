import {
  Component,
  EventEmitter,
  inject,
  Input,
  Output,
  TemplateRef,
  ViewChild,
  OnInit,
  HostListener,
  ElementRef,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { StateFacade, ExportService, LanguageService } from '../../../../core';
import { Surveyor, UIHelper, TranslatePipe, HighlightTextPipe } from '../../../../shared';
import {
  SharedTableComponent,
  TableColumn,
  SearchInputComponent,
  PagenationComponent,
  ModelService,
} from '../../../../ui-system';
import { SURVEYORS_COLUMNS } from '../../table-config/surveyors.column';
import { SurveyorDetailsModalComponent } from '../surveyor-details-modal/surveyor-details-modal.component';
import { SurveyorManagementPageComponent } from '../surveyor-management-page/surveyor-management-page.component';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  selector: 'app-surveyors-tab',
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
  templateUrl: './surveyors-tab.component.html',
})
export class SurveyorsTabComponent implements OnInit {
  private readonly auth = inject(AuthService);
  readonly state = inject(StateFacade);
  private readonly modal = inject(ModelService);
  readonly ls = inject(LanguageService);
  private exportService: ExportService = inject(ExportService);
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

  readonly UIHelper = UIHelper;

  private _surveyors: Surveyor[] = [];
  visibleCount = 10;
  private _scrollGuard = false;

  @Input({ required: true })
  set surveyors(value: Surveyor[]) {
    this._surveyors = value;
    if (this.infiniteScroll && value.length === 0) this.visibleCount = 10;
  }
  get surveyors(): Surveyor[] {
    return this._surveyors;
  }

  get displayedSurveyors(): Surveyor[] {
    return this.infiniteScroll ? this._surveyors.slice(0, this.visibleCount) : this._surveyors;
  }
  isAdmin(): boolean {
    return this.auth.isAdmin();
  }
  @Input() loading = false;
  @Input() page = 1;
  @Input() totalPages = 1;
  @Input() totalCount = 0;
  @Input() pageSize = 1;
  @Input() showPagination = true;
  @Input() clickableName = true;
  @Input() showMapAction = true;
  @Input() infiniteScroll = false;
  @Input() highlightQuery = '';

  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChangEmitter = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();

  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<unknown>;
  @ViewChild('actionsTpl', { static: true }) actionsTpl!: TemplateRef<unknown>;
  @ViewChild('vehicleType', { static: true }) vehicleType!: TemplateRef<unknown>;

  public columns: TableColumn[] = [];

  onPageChange(newPage: number) {
    this.page = newPage;
    this.pageChangEmitter.emit(this.page);
  }

  onPageSizeChange(size: number): void {
    this.pageSizeChange.emit(size);
  }

  public ngOnInit(): void {
    this.columns = SURVEYORS_COLUMNS(
      this.viewInMap.bind(this),
      this.statusTpl,
      this.actionsTpl,
      this.vehicleType,
      this.clickableName,
    );
  }

  exportPdf(): void {
    const exportData = this._surveyors.map((x) => ({
      'Surveyor Name': x.name || '—',
      Status: UIHelper.getSurveyorStatusText(x.status),
      'Vehicle Type': UIHelper.getSurveyorVehicleTypeText(x.vehicleType),
      'Assigned Cases': x.assignedCaseCount ?? 0,
      City: x.cityNameEn || '—',
      Zone: x.zoneNameEn || '—',
      'Sub Zone': x.subZoneNameEn || '—',
      Latitude: x.latitude,
      Longitude: x.longitude,
    }));

    this.exportService.exportToPdf(exportData, 'Surveyors-List', 'Surveyors List');
  }

  exportExcel(): void {
    const exportData = this._surveyors.map((x) => ({
      'Surveyor Name': x.name || '—',
      Status: UIHelper.getSurveyorStatusText(x.status),
      'Vehicle Type': UIHelper.getSurveyorVehicleTypeText(x.vehicleType),
      'Assigned Cases': x.assignedCaseCount ?? 0,
      City: x.cityNameEn || '—',
      Zone: x.zoneNameEn || '—',
      'Sub Zone': x.subZoneNameEn || '—',
      Latitude: x.latitude,
      Longitude: x.longitude,
      Location: `https://www.google.com/maps?q=${x.latitude},${x.longitude}`,
    }));
    this.exportService.exportToExcel(exportData, 'Surveyors-List');
  }

  exportCsv(): void {
    const exportData = this._surveyors.map((x) => ({
      'Surveyor Name': x.name || '—',
      Status: UIHelper.getSurveyorStatusText(x.status),
      'Vehicle Type': UIHelper.getSurveyorVehicleTypeText(x.vehicleType),
      'Assigned Cases': x.assignedCaseCount ?? 0,
      City: x.cityNameEn || '—',
      Zone: x.zoneNameEn || '—',
      'Sub Zone': x.subZoneNameEn || '—',
      Latitude: x.latitude,
      Longitude: x.longitude,
      Location: `https://www.google.com/maps?q=${x.latitude},${x.longitude}`,
    }));

    this.exportService.exportToCsv(exportData, 'Surveyors-List');
  }

  public openEditSurveyor(row: Surveyor): void {
    const ref = this.modal.open({
      title: `${this.ls.instant('surveyors.edit')} — ${row.name ?? ''}`,
      component: SurveyorManagementPageComponent,
      size: 'xl',
      data: { id: row.id },
    });
    ref.result.then((result) => {
      if (!result) return;
      if (result.id) {
        this._surveyors = this._surveyors.map((s: Surveyor) =>
          s.id === result.id ? { ...s, ...result } : s,
        );
        const stateUpdated = this.state.surveyors$.value.map((s: Surveyor) =>
          s.id === result.id ? { ...s, ...result } : s,
        );
        this.state.surveyors$.next(stateUpdated);
      } else {
        this.refresh.emit();
      }
    });
  }

  public openCreateSurveyor(): void {
    const ref = this.modal.open({
      title: this.ls.instant('surveyors.create'),
      component: SurveyorManagementPageComponent,
      size: 'xl',
      data: null,
    });
    ref.result.then((result) => {
      if (result) this.refresh.emit();
    });
  }

  public openSurveyorsDetails(row: Surveyor): void {
    this.modal.open({
      title: `${this.ls.instant('surveyors.surveyor')} — ${row.name ?? ''}`,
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
        setTimeout(() => {
          this._scrollGuard = false;
        }, 300);
      }
    }
  }

  viewInMap(row: Surveyor) {
    this.state.latLongCoordinate$.next({
      selectedSurveyorId: row.id,
      lat: row.latitude,
      long: row.longitude,
    });
    const mapElement = document.querySelector('app-map-view');
    if (mapElement) {
      mapElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  onSearch(value: string): void {
    if (this.infiniteScroll) this.visibleCount = 10;
    this.emitSearch.emit(value);
  }
}

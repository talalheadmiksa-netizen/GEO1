import { Component, EventEmitter, inject, Input, Output, TemplateRef, ViewChild } from "@angular/core";
import { CommonModule, DatePipe } from "@angular/common";
import { Surveyor, SurveyorTypeEnum } from "../../../../shared/models/domain.models";
import {
  SharedTableComponent,
  TableColumn,
} from "../../../../ui-system/shared-table.component";
import { SURVEYORS_COLUMNS } from "../../table-config/surveyors.column";
import { UIHelper } from '../../../../shared/ui-helpers/uiHelpers';
import { StateFacade } from "../../../../core/state.facade";
import { SearchInputComponent } from "../../../../ui-system/search-input/search-input/search-input.component";
import { getSurveyorStatusText, getSurveyorTypeClass } from "../../../../shared/constants/surveyor-status.map";
import { PagenationComponent } from "../../../../ui-system/pagenation/pagenation.component";
import { ModelService } from "../../../../ui-system/model/model.service";
import { SurveyorDetailsModalComponent } from "../surveyor-details-modal/surveyor-details-modal.component";
import { ExportService } from "../../../../core/export.service";
import { TranslatePipe } from "../../../../shared/pipes/translate.pipe";
import { LanguageService } from "../../../../core/language.service";
import { AuthService } from "../../../../core/auth.service";
import { HighlightTextPipe } from "../../../../shared/pipes/highlight-text.pipe";
import { SurveyorManagementPageComponent } from "../surveyor-management-page/surveyor-management-page.component";

@Component({
  selector: "app-surveyors-tab",
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent, TranslatePipe, HighlightTextPipe],
  providers: [DatePipe],
  templateUrl: './surveyors-tab.component.html',
})
export class SurveyorsTabComponent {
  constructor(private exportService: ExportService, private datePipe: DatePipe) { }
  UIHelper = UIHelper;
  private readonly auth = inject(AuthService);
  readonly state = inject(StateFacade);
  private readonly modal = inject(ModelService);
  readonly ls = inject(LanguageService);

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
 isAdmin(): boolean {
    return this.auth.isAdmin();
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
  @Input() highlightQuery = '';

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

  public openEditSurveyor(row: Surveyor): void {
    const ref = this.modal.open({
      title: `${this.ls.instant('surveyors.edit')} — ${row.name ?? ''}`,
      component: SurveyorManagementPageComponent,
      size: 'xl',
      data: { id: row.id },
    });
    ref.result.then(result => {
      if (!result) return;
      if (result.id) {
        this._surveyors = this._surveyors.map((s: Surveyor) =>
          s.id === result.id ? { ...s, ...result } : s
        );
        const stateUpdated = this.state.surveyors$.value.map((s: Surveyor) =>
          s.id === result.id ? { ...s, ...result } : s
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
    ref.result.then(result => {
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




  public getSurveyorStatusText(status: number): string {
    const keys: Record<number, string> = {
      1: 'surveyors.statusActive',
      2: 'surveyors.statusOffline',
      3: 'surveyors.statusOnBreak',
    };
    return this.ls.instant(keys[status] ?? 'surveyors.statusOffline');
  }

  public getVehicleTypeText(type: number): string {
    return type === 2
      ? this.ls.instant('surveyors.vehicleMotorcycle')
      : this.ls.instant('surveyors.vehicleCar');
  }

}

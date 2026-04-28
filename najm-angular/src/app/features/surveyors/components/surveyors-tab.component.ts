import { Component, EventEmitter, inject, Input, Output, TemplateRef, ViewChild } from "@angular/core";
import { CommonModule, DatePipe } from "@angular/common";
import { Surveyor, SurveyorTypeEnum } from "../../../models/domain.models";
import {
  SharedTableComponent,
  TableColumn,
} from "../../../ui-system/shared-table.component";
import { SURVEYORS_COLUMNS } from "../table-config/surveyors.column";
import { UIHelper } from '../../../shared/ui-helpers/uiHelpers';
import { StateFacade } from "../../../core/state.facade";
import { SearchInputComponent } from "../../../ui-system/search-input/search-input/search-input.component";
import { getSurveyorStatusText, getSurveyorTypeClass } from "../../../shared/constants/surveyor-status.map";
import { PagenationComponent } from "../../../ui-system/pagenation/pagenation.component";
import { ModelService } from "../../../ui-system/model/model.service";
import { SurveyorDetailsModalComponent } from "./surveyor-details-modal/surveyor-details-modal.component";
import { SurveyorManagementPageComponent } from "./surveyor-management-page.component";
import { ExportService } from "../../../core/export.service";
import { TranslatePipe } from "../../../shared/pipes/translate.pipe";
import { LanguageService } from "../../../core/language.service";
import { AuthService } from "../../../core/auth.service";
import { HighlightTextPipe } from "../../../shared/pipes/highlight-text.pipe";

@Component({
  selector: "app-surveyors-tab",
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent, TranslatePipe, HighlightTextPipe],
  providers: [DatePipe],
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full">

      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-bold text-gray-800">{{ 'surveyors.title' | translate }}</h3>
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
    <img src="assets/icons/plus-white.svg" class="w-4 h-4" alt="" />
    {{ 'surveyors.create' | translate }}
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

          <app-search-input (search)="onSearch($event)"></app-search-input>
        </div>
      </div>

      <div class="flex-1 overflow-auto p-2 scrollbar-thin scrollbar-thumb-[#22c55e] scrollbar-track-transparent"
           (scroll)="onScroll($event)">
        <app-shared-table
          [data]="displayedSurveyors"
          [columns]="columns"
          [loading]="loading"
          [highlightQuery]="highlightQuery">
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

    <ng-template #statusTpl let-row let-highlightQuery="highlightQuery">
      <div class="flex items-center gap-2">
        <p class="px-2 py-1 rounded-full text-xs" [ngClass]="UIHelper.getSurveryStatusClasses(row.status)"
           [innerHTML]="getSurveyorStatusText(row.status) | highlightText: highlightQuery">
        </p>
      </div>
    </ng-template>

    <ng-template #actionsTpl let-row>
      <div class="flex items-center gap-2">
       

        <!-- View Eye -->
        <button
          class="hover:opacity-75 transition-opacity"
          (click)="openSurveyorsDetails(row)"
          title="View"
        >
          <img src="assets/icons/eye.svg" class="w-5 h-5" alt="View" />
        </button>
         <button *ngIf="isAdmin()"
          class="hover:opacity-75 transition-opacity"
          (click)="openEditSurveyor(row)"
          title="Edit"
        >
          <img src="assets/icons/edit.svg" class="w-5 h-5" alt="Edit" />
        </button>

        <!-- Map Icon -->
        <button
          *ngIf="showMapAction"
          class="hover:opacity-75 transition-opacity"
          (click)="viewInMap(row)"
          title="Show on map"
        >
          <img src="assets/icons/map-marker.svg" class="w-5 h-5" alt="Map" />
        </button>
      </div>
    </ng-template>

    <ng-template #vehicleType let-row let-highlightQuery="highlightQuery">
  <span class="px-2 py-1 rounded-full text-xs" [ngClass]="typeClassMap(row.vehicleType)"
        [innerHTML]="getVehicleTypeText(row.vehicleType) | highlightText: highlightQuery">
  </span>
</ng-template>
  `,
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

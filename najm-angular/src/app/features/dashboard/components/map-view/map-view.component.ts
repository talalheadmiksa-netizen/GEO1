import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnDestroy,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Subscription, firstValueFrom } from 'rxjs';
import {
  ApiService,
  GoogleMapsService,
  LanguageService,
  ConnectionStateService,
  StateFacade,
} from '../../../../core';
import {
  LatLongCoordinate,
  Surveyor,
  CaseItem,
  CaseStatusEnum,
  CaseTypeEnum,
  AssignStatus,
  SurveyorStatusEnum,
  TranslatePipe,
} from '../../../../shared';
import { ModelService } from '../../../../ui-system';
import { AvailableSurveyorsComponent } from '../../../surveyors';
import { MapAnimationService } from '../../services/map-animation.service';
import { MapCaseMarkerService } from '../../services/map-case-marker.service';
import { MapIconService } from '../../services/map-icon.service';
import { MapPopupTrackerService } from '../../services/map-popup-tracker.service';
import { MapRouteService } from '../../services/map-route.service';
import { MapSurveyorMarkerService } from '../../services/map-surveyor-marker.service';
import { LegendTabComponent } from '../legend/legend-tab.component';
import { CaseMapPopupComponent } from './case-map-popup/case-map-popup.component';
import { SurveyorMapPopupComponent } from './surveyor-map-popup/surveyor-map-popup.component';
import { ConnectionStatusHelper } from '../../helpers/connection-status.helper';
import { AuthService } from '../../../auth/services/auth.service';
import { CasesService } from '../../../cases';
import { CaseDetailsModalComponent } from '../../../cases/components/case-details-modal/case-details-modal.component';
import { CaseManagementPageComponent } from '../../../cases/components/case-managment-page/case-management-page.component';
import { SurveyorDetailsModalComponent } from '../../../surveyors/components/surveyor-details-modal/surveyor-details-modal.component';
import { SurveyorManagementPageComponent } from '../../../surveyors/components/surveyor-management-page/surveyor-management-page.component';

export interface SurveyorTableRow {
  id: string;
  caseNumber: string;
  status: number;
  caseType: number;
  createdDate: string | null;
  city: string;
  zone: string;
  etaMinutes: number | null | undefined;
  etaArrivalTime: string | null;
  createdAt: string;
  assignmentTimeUtc: string | null;
  isActive: boolean;
  latitude: number;
  longitude: number;
  travelMinutes: number | null;
  travelSeconds: number | null;
}

@Component({
  selector: 'app-map-view',
  standalone: true,
  imports: [
    CommonModule,
    LegendTabComponent,
    TranslatePipe,
    CaseMapPopupComponent,
    SurveyorMapPopupComponent,
  ],
  providers: [
    MapIconService,
    MapRouteService,
    MapCaseMarkerService,
    MapSurveyorMarkerService,
    MapPopupTrackerService,
    MapAnimationService,
    DatePipe
  ],
  templateUrl: './map-view.component.html',
  styleUrl: './map-view.component.css',
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly zone = inject(NgZone);
  readonly state = inject(StateFacade);
  private readonly apiService = inject(ApiService);
  private readonly caseServices = inject(CasesService);
  public connection: ConnectionStateService = inject(ConnectionStateService);
  readonly ls = inject(LanguageService);
  private datePipe = inject(DatePipe)

  private readonly mapsService = inject(GoogleMapsService);
  private readonly modal = inject(ModelService);
  private readonly caseMarkers = inject(MapCaseMarkerService);
  private readonly surveyorMarkers = inject(MapSurveyorMarkerService);
  private readonly routes = inject(MapRouteService);
  private readonly popupTracker = inject(MapPopupTrackerService);
  private readonly mapAnimation = inject(MapAnimationService);
  activeEtaMinutes: number | null = null;
  private etaCountdownInterval: ReturnType<typeof setInterval> | null = null;

  @ViewChild('mapHost', { static: true })
  private readonly mapHost!: ElementRef<HTMLDivElement>;

  @ViewChild('mapWrapper', { static: true })
  private readonly mapWrapper!: ElementRef<HTMLDivElement>;

  @ViewChild('popupHost', { static: true })
  private readonly popupHost!: ElementRef<HTMLDivElement>;

  @ViewChild('mapSection', { static: true })
  private readonly mapSection!: ElementRef<HTMLElement>;

  @Input() set latLongCoordinate(value: LatLongCoordinate) {
    this._latLongCoordinate = value;
    this.focusMap(value);
    this.closePopup();
  }

  @Input() set surveyors(value: Surveyor[]) {
    this._surveyors = value ?? [];
    this.popupLoadedSurveyorId = null;
    this.renderSurveyors();
    this.syncHighlightedRoute();
  }

  @Input() set cases(value: CaseItem[]) {
    this._cases = value ?? [];
    this.renderCases();
    this.syncHighlightedRoute();
  }

  @Output() readonly caseAction = new EventEmitter<CaseItem>();

  private map?: google.maps.Map;
  private mapClickListener?: google.maps.MapsEventListener;
  private langSub?: Subscription;
  private highlightedSurveyorId: string | undefined;
  private highlightedCaseId: string | undefined;
  private loadingCasePopupId: string | null = null;
  private popupLoadedSurveyorId: string | null = null;
  private popupRequestSeq = 0;
  private _surveyors: Surveyor[] = [];
  private _cases: CaseItem[] = [];
  private _latLongCoordinate: LatLongCoordinate = {
    lat: 24.7136,
    long: 46.6753,
  };

  popupVisible = false;
  popupX = 0;
  popupY = 0;
  popupType: 'case' | 'surveyor' | null = null;
  selectedCase: CaseItem | null = null;
  selectedSurveyor: Surveyor | null = null;
  caseFields: { label: string; value: string | number }[] = [];
  surveyorTableData: SurveyorTableRow[] = [];

  // Context menu state
  contextMenuVisible = false;
  contextMenuX = 0;
  contextMenuY = 0;
  contextMenuSurveyor: Surveyor | null = null;
  contextMenuHasRoute = false;
  contextMenuHasAssignedCase = false;

  // Map right-click context menu state
  mapContextMenuVisible = false;
  mapContextMenuX = 0;
  mapContextMenuY = 0;
  private suppressMapContextMenu = false;

  /** Surveyor IDs whose routes were manually removed — skip auto-redraw until explicitly drawn */
  private readonly suppressedRoutes = new Set<string>();

  private activeMarkerId: string | null = null;

  readonly ConnectionStatusHelper = ConnectionStatusHelper;

  private readonly fullscreenChangeHandler = (): void => {
    const fsEl =
      document.fullscreenElement ??
      (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement;
    if (fsEl) {
      fsEl.appendChild(this.popupHost.nativeElement);
      this.mapWrapper.nativeElement.classList.add('fs-active');
    } else {
      this.mapWrapper.nativeElement.appendChild(this.popupHost.nativeElement);
      this.mapWrapper.nativeElement.classList.remove('fs-active');
    }

    window.setTimeout(() => this.refreshPopupPosition(), 200);
  };

  private readonly onResize = (): void => {
    if (!this.map) {
      return;
    }

    google.maps.event.trigger(this.map, 'resize');
    window.setTimeout(() => this.refreshPopupPosition(), 100);
  };

  private readonly onMapContextMenu = (e: MouseEvent): void => {
    e.preventDefault();

    // Skip if a surveyor marker consumed this right-click
    if (this.suppressMapContextMenu) {
      this.suppressMapContextMenu = false;
      return;
    }

    const sectionRect = this.mapSection?.nativeElement.getBoundingClientRect();
    const x = sectionRect ? e.clientX - sectionRect.left : e.clientX;
    const y = sectionRect ? e.clientY - sectionRect.top : e.clientY;

    this.zone.run(() => {
      this.closePopup();
      this.closeContextMenu();
      this.mapContextMenuX = x;
      this.mapContextMenuY = y;
      this.mapContextMenuVisible = true;
    });
  };

  async ngAfterViewInit(): Promise<void> {
    await this.mapsService.load();
    this.popupTracker.init();

    this.map = new google.maps.Map(this.mapHost.nativeElement, {
      center: {
        lat: this._latLongCoordinate.lat,
        lng: this._latLongCoordinate.long,
      },
      zoom: 13,
      mapId: 'najm-geolocator',
    });

    this.routes.init(this.map);
    this.mapAnimation.init(this.map);
    this.caseMarkers.init(this.map, (item, position) =>
      this.openPopup(item.id, position, 'case', item),
    );
    this.surveyorMarkers.init(this.map, {
      onMarkerClick: (surveyor, position) =>
        this.openPopup(surveyor.id, position, 'surveyor', surveyor),
      onMarkerRightClick: (surveyor, _position, mouseEvent) =>
        this.onSurveyorRightClick(surveyor, mouseEvent as unknown as MouseEvent),
      onActiveSurveyorUpdate: (surveyor, position) => {
        if (this.activeMarkerId !== surveyor.id) {
          return;
        }

        this.selectedSurveyor = surveyor;
        this.popupTracker.update(position);
      },
      onActivePositionUpdate: (surveyorId, position) => {
        this.updateHighlightedRoutePosition(surveyorId, position);
        if (this.activeMarkerId === surveyorId) {
          this.popupTracker.update(position);
        }
      },
      onTrackedPositionUpdate: (surveyorId, position) =>
        this.updateHighlightedRoutePosition(surveyorId, position),
      onMarkerRemoved: (surveyorId) => {
        this.routes.removeRoute(surveyorId);
        if (this.activeMarkerId === surveyorId) {
          this.closePopup();
        }
      },
      getRouteBearing: (surveyorId, position) =>
        this.routes.getSurveyorBearing(surveyorId, position),
    });

    this.mapClickListener = this.map.addListener('click', () => {
      this.closePopup();
      this.closeContextMenu();
      this.closeMapContextMenu();
    });

    // Native contextmenu on the map container — always fires, always has coordinates
    this.mapHost.nativeElement.addEventListener('contextmenu', this.onMapContextMenu);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('fullscreenchange', this.fullscreenChangeHandler);
    document.addEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);

    this.focusMap(this._latLongCoordinate);
    this.renderSurveyors();
    this.renderCases();

    this.langSub = this.ls.translations$.subscribe(() => {
      this.caseMarkers.refreshLanguage();
      this.surveyorMarkers.refreshLanguage();
    });
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
    this.closePopup();
    this.caseMarkers.destroy();
    this.surveyorMarkers.destroy();
    this.routes.destroy();
    this.mapAnimation.destroy();
    this.mapClickListener?.remove();
    this.mapHost?.nativeElement.removeEventListener('contextmenu', this.onMapContextMenu);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('fullscreenchange', this.fullscreenChangeHandler);
    document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
  }

  isAdmin(): boolean {
    return this.auth.isAdmin();
  }

  resetAllRouteColors(): void {
    this.routes.resetAllRouteColors();
  }

  onCaseAction(): void {
    if (this.selectedCase) {
      this.caseAction.emit(this.selectedCase);
    }
  }

  onPopupAssign(event: { selectedCase: CaseItem; assignType: number }): void {
    this.assignToCase(event.selectedCase, event.assignType);
  }

  async assignToCase(selectedCase: CaseItem, assign: number): Promise<void> {
    const title = `${this.ls.instant(
      assign === AssignStatus.Assign ? 'map.assignTitle' : 'map.reassignTitle',
    )} ${selectedCase.caseNumber}`;
    const modalRef = this.modal.open({
      title,
      component: AvailableSurveyorsComponent,
      size: 'xl',
      data: {
        selectedCase,
        assigned: assign,
      },
    });

    const result = await modalRef.result;
    if (!result || !this.selectedCase) {
      return;
    }

    const caseId = this.selectedCase.id;
    this.selectedCase.status = CaseStatusEnum.Assigned;
    this.selectedCase.assignedSurveyorId = result.surveyorId;
    this.selectedCase.assignedSurveyorName = result.surveyorName;
    this.caseFields = this.buildCaseFields(this.selectedCase);

    const item = this._cases.find((current) => current.id === caseId);
    if (item) {
      item.status = CaseStatusEnum.Assigned;
      item.assignedSurveyorId = result.surveyorId;
      item.assignedSurveyorName = result.surveyorName;
    }

    const updatedCases = this.state.cases$.value.map((current) =>
      current.id === caseId
        ? {
            ...current,
            status: CaseStatusEnum.Assigned,
            assignedSurveyorId: result.surveyorId,
            assignedSurveyorName: result.surveyorName,
          }
        : current,
    );
    this.state.cases$.next(updatedCases);

    this.renderCases();
    const updatedCase = this._cases.find((current) => current.id === caseId);
    if (updatedCase) {
      this.caseMarkers.animateCaseUpdate(caseId, updatedCase);
    }
  }

  trackByCaseNumber(_index: number, item: { caseNumber: string }): string {
    return item.caseNumber;
  }

  openCaseDetails(row: SurveyorTableRow): void {
    // Build a minimal CaseItem so the modal can fetch full details by id
    const caseItem: CaseItem = {
      id: row.id,
      caseNumber: row.caseNumber,
      status: row.status,
      caseType: row.caseType,
      latitude: row.latitude,
      longitude: row.longitude,
      etaMinutes: row.etaMinutes ?? undefined,
      registrationTimeUtc: row.createdAt,
      assignmentTimeUtc: row.assignmentTimeUtc ?? undefined,
    } as CaseItem;

    this.modal.open({
      title: `${this.ls.instant('cases.case')} — ${row.caseNumber}`,
      component: CaseDetailsModalComponent,
      size: 'lg',
      data: caseItem,
    });
  }

  openSurveyorDetails(): void {
    if (!this.selectedCase?.assignedSurveyorId) return;

    // Try to find the full surveyor object from the loaded list
    const surveyor = this._surveyors.find(
      (s) => s.id === this.selectedCase!.assignedSurveyorId?.toString(),
    );

    // Build a minimal Surveyor if not found in list
    const surveyorData: Surveyor = surveyor ?? {
      id: this.selectedCase.assignedSurveyorId!,
      name: this.selectedCase.assignedSurveyorName ?? undefined,
      status: SurveyorStatusEnum.Active,
      vehicleType: 1,
      latitude: 0,
      longitude: 0,
    };

    this.modal.open({
      title: surveyorData.name ?? this.ls.instant('surveyors.details'),
      component: SurveyorDetailsModalComponent,
      size: 'lg',
      data: surveyorData,
    });
  }

  onSurveyorRightClick(surveyor: Surveyor, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.closeMapContextMenu();
    this.suppressMapContextMenu = true;
    const hasRoute = this.routes.hasRoute(surveyor.id);
    const assignedCase = this.getRouteCaseForSurveyor(surveyor.id);
    const hasAssignedCase = !!assignedCase;

    // Position relative to the section element so it works regardless of scroll
    const sectionRect = this.mapSection?.nativeElement.getBoundingClientRect();
    const x = sectionRect ? event.clientX - sectionRect.left : event.clientX;
    const y = sectionRect ? event.clientY - sectionRect.top : event.clientY;

    this.contextMenuSurveyor = surveyor;
    this.contextMenuHasRoute = hasRoute;
    this.contextMenuHasAssignedCase = hasAssignedCase;
    this.contextMenuX = x;
    this.contextMenuY = y;
    this.contextMenuVisible = true;
  }

  closeContextMenu(): void {
    this.contextMenuVisible = false;
    this.contextMenuSurveyor = null;
  }

  // ── Map right-click context menu ───────────────────────────────────────────

  closeMapContextMenu(): void {
    this.mapContextMenuVisible = false;
  }

  mapContextMenuCreateCase(): void {
    this.closeMapContextMenu();

    const ref = this.modal.open({
      title: this.ls.instant('cases.create'),
      component: CaseManagementPageComponent,
      size: 'xl',
      data: null,
    });

    ref.result.then((result) => {
      if (result) this.state.applyFilters();
    });
  }

  mapContextMenuCreateSurveyor(): void {
    this.closeMapContextMenu();

    const ref = this.modal.open({
      title: this.ls.instant('surveyors.create'),
      component: SurveyorManagementPageComponent,
      size: 'xl',
      data: null,
    });

    ref.result.then((result) => {
      if (result) this.state.applyFilters();
    });
  }

  contextMenuDrawRoute(): void {
    const surveyor = this.contextMenuSurveyor;
    this.closeContextMenu();
    if (!surveyor) return;

    // Clear suppression so syncHighlightedRoute will draw it
    this.suppressedRoutes.delete(surveyor.id);

    // Focus the surveyor to trigger route drawing
    this.state.latLongCoordinate$.next({
      selectedSurveyorId: surveyor.id,
      lat: surveyor.latitude,
      long: surveyor.longitude,
    });
  }

  contextMenuRemoveRoute(): void {
    const surveyor = this.contextMenuSurveyor;
    this.closeContextMenu();
    if (!surveyor) return;

    // Suppress auto-redraw for this surveyor
    this.suppressedRoutes.add(surveyor.id);
    this.routes.removeRoute(surveyor.id);
  }

  contextMenuViewSurveyor(): void {
    const surveyor = this.contextMenuSurveyor;
    this.closeContextMenu();
    if (!surveyor) return;

    this.modal.open({
      title: surveyor.name ?? this.ls.instant('surveyors.details'),
      component: SurveyorDetailsModalComponent,
      size: 'lg',
      data: surveyor,
    });
  }

  private focusMap(value: LatLongCoordinate): void {
    if (!this.map) {
      return;
    }

    const selectedSurveyorId = value.selectedSurveyorId || undefined;
    const selectedCaseId = value.selectedCaseId || undefined;
    
    if (this.highlightedSurveyorId && this.highlightedSurveyorId !== selectedSurveyorId) {
      this.routes.removeRoute(this.highlightedSurveyorId);
    }

    this.highlightedSurveyorId = selectedSurveyorId;
    this.highlightedCaseId = selectedCaseId;
    this.routes.setHighlightedSurveyorId(this.highlightedSurveyorId);
    this.surveyorMarkers.setTrackedSurveyorId(this.highlightedSurveyorId ?? null);

    // Clear suppression when explicitly focusing a surveyor from outside (table row click)
    if (selectedSurveyorId) {
      this.suppressedRoutes.delete(selectedSurveyorId);
      this.syncHighlightedRoute();
    }

    // Use smooth animation for pan and zoom to prevent flickering
    // Zoom in when selecting either a surveyor or a case
    const shouldZoomIn = !!(selectedSurveyorId || selectedCaseId);
    const targetZoom = shouldZoomIn ? 16 : 13;
    this.mapAnimation.smoothTransition({
      center: { lat: value.lat, lng: value.long },
      zoom: targetZoom,
      duration: 800,
    });
  }

  private renderSurveyors(): void {
    if (!this.map) {
      return;
    }

    this.surveyorMarkers.render(this._surveyors, this.activeSurveyorMarkerId);
  }

  private renderCases(): void {
    if (!this.map) {
      return;
    }

    this.caseMarkers.render(this._cases, this.activeMarkerId, (item, position) => {
      if (this.popupType !== 'case' || this.activeMarkerId !== item.id) {
        return;
      }

      if (this.loadingCasePopupId === item.id) {
        this.popupTracker.update(position);
        return;
      }

      if (!this.selectedCase || this.selectedCase.id === item.id) {
        this.selectedCase = item;
        this.caseFields = this.buildCaseFields(item);
      }

      this.popupTracker.update(position);
    });
  }

  private get activeSurveyorMarkerId(): string | null {
    return this.popupType === 'surveyor' ? this.activeMarkerId : null;
  }

  private syncHighlightedRoute(): void {
    if (!this.highlightedSurveyorId) {
      return;
    }

    // Skip if the user manually removed this route
    if (this.suppressedRoutes.has(this.highlightedSurveyorId)) {
      return;
    }

    const surveyor = this._surveyors.find((item) => item.id === this.highlightedSurveyorId);
    if (!surveyor) {
      this.routes.removeRoute(this.highlightedSurveyorId);
      return;
    }

    this.routes.syncSurveyorRoute(
      surveyor,
      this.getRouteCaseForSurveyor(surveyor.id),
      () => this.surveyorMarkers.getPosition(surveyor.id),
      (bearing) => this.surveyorMarkers.setMarkerRotation(surveyor.id, bearing),
    );

    const position = this.surveyorMarkers.getPosition(surveyor.id);
    if (position) {
      this.routes.updateSurveyorRoutePosition(surveyor.id, position);
    }
  }

  private updateHighlightedRoutePosition(surveyorId: string, position: google.maps.LatLng): void {
    if (this.highlightedSurveyorId !== surveyorId) {
      return;
    }

    this.routes.updateSurveyorRoutePosition(surveyorId, position);
  }

  private closePopup(cancelPending = true): void {
    if (cancelPending) {
      this.popupRequestSeq++;
    }

    this.clearEtaCountdown();
    this.popupTracker.close();
    this.activeMarkerId = null;
    this.popupVisible = false;
    this.popupType = null;
    this.selectedCase = null;
    this.selectedSurveyor = null;
    this.caseFields = [];
    this.loadingCasePopupId = null;
    this.surveyorMarkers.setActiveSurveyorId(null);
  }

  private async openPopup(
    id: string,
    latLng: google.maps.LatLng,
    type: 'case' | 'surveyor',
    data: CaseItem | Surveyor,
  ): Promise<void> {
    if (!this.map) {
      return;
    }

    const requestId = ++this.popupRequestSeq;
    this.closePopup(false);
    this.activeMarkerId = id;
    this.popupType = type;
    this.surveyorMarkers.setActiveSurveyorId(type === 'surveyor' ? id : null);

    if (type === 'case') {
      await this.loadCasePopup(data as CaseItem, requestId);
    } else {
      await this.loadSurveyorPopup(data as Surveyor, id, requestId);
    }

    if (requestId !== this.popupRequestSeq) {
      return;
    }

    if (type === 'case' && !this.selectedCase) {
      return;
    }

    this.popupVisible = true;
    this.popupTracker.open(this.map, latLng, (x, y) => {
      this.popupX = x;
      this.popupY = y;
    });
  }

  private async loadCasePopup(item: CaseItem, requestId: number): Promise<void> {
    this.loadingCasePopupId = item.id;
    this.selectedCase = null;
    this.caseFields = [];

    try {
      const freshCase = await firstValueFrom(this.apiService.getCaseById(item.id));
      if (requestId !== this.popupRequestSeq) {
        return;
      }

      this.loadingCasePopupId = null;
      this.syncFreshCase(freshCase);
      this.selectedCase = freshCase;
      this.caseFields = this.buildCaseFields(freshCase);
    } catch (error) {
      console.error('Error fetching case details', error);
      if (requestId === this.popupRequestSeq) {
        this.closePopup();
      }
    }
  }

  private syncFreshCase(freshCase: CaseItem): void {
    const mergeCase = (current: CaseItem): CaseItem =>
      current.id === freshCase.id ? { ...current, ...freshCase } : current;

    if (this._cases.some((current) => current.id === freshCase.id)) {
      this._cases = this._cases.map(mergeCase);
    }

    const stateCases = this.state.cases$.value;
    if (!stateCases.some((current) => current.id === freshCase.id)) {
      return;
    }

    this.state.cases$.next(stateCases.map(mergeCase));
  }

  private async loadSurveyorPopup(
    surveyor: Surveyor,
    id: string,
    requestId: number,
  ): Promise<void> {
    this.selectedSurveyor = surveyor;

    if (this.popupLoadedSurveyorId === id) {
      return;
    }

    this.popupLoadedSurveyorId = id;
    this.surveyorTableData = await this.buildSurveyorRows(surveyor);
    this.clearEtaCountdown();
    this.fetchActiveEta(surveyor, requestId);
  }

  private getRouteCaseForSurveyor(surveyorId: string): CaseItem | undefined {
    // If a specific case is highlighted and it belongs to this surveyor, use it
    if (this.highlightedCaseId) {
      const selectedCase = this._cases.find((item) => item.id === this.highlightedCaseId);
      if (selectedCase && this.isRoutableCaseForSurveyor(selectedCase, surveyorId)) {
        return selectedCase;
      }
    }

    // Otherwise, find the surveyor's own assigned cases
    const assigned = this._cases.filter(
      (item) => this.isRoutableCaseForSurveyor(item, surveyorId),
    );
    if (assigned.length === 0) return undefined;
    return assigned.reduce((earliest, item) => {
      const itemTime = this.getAssignmentTime(item);
      const minTime = this.getAssignmentTime(earliest);
      return itemTime < minTime ? item : earliest;
    });
  }

  private isRoutableCaseForSurveyor(item: CaseItem, surveyorId: string): boolean {
    return (
      item.assignedSurveyorId?.toString() === surveyorId &&
      item.status === CaseStatusEnum.Assigned
    );
  }

  private getAssignmentTime(item: CaseItem): number {
    if (!item.assignmentTimeUtc) {
      return Infinity;
    }

    const timestamp = new Date(item.assignmentTimeUtc).getTime();
    return Number.isNaN(timestamp) ? Infinity : timestamp;
  }

  private buildCaseFields(item: CaseItem): { label: string; value: string | number }[] {
    const statusKey: Record<number, string> = {
      1: 'cases.statusRegistered',
      2: 'cases.statusAssigned',
      3: 'cases.statusArrived',
      4: 'cases.statusClosed',
      5: 'cases.statusRejected',
      6: 'cases.statusDuplicate',
    };
    const rows: { label: string; value: string | number }[] = [
      {
        label: this.ls.instant('map.fieldStatus'),
        value: this.ls.instant(statusKey[item.status] ?? 'cases.typeUnknown'),
      },
      {
        label: this.ls.instant('map.fieldType'),
        value:
          item.caseType === CaseTypeEnum.RMS
            ? this.ls.instant('cases.typeRMS')
            : this.ls.instant('cases.typeNormal'),
      },
      {
        label: this.ls.instant('map.fieldSurveyor'),
        value: item.assignedSurveyorName ?? item.assignedSurveyorId ?? '-',
      },
      {
        label: this.ls.instant('map.fieldCreatedAt'),
        value: this.fmtTime(item.createdTimeUtc || item.registrationTimeUtc),
      },
    ];

    if (item.assignmentTimeUtc) {
      rows.push({
        label: this.ls.instant('map.fieldAssignedAt'),
        value: this.fmtTime(item.assignmentTimeUtc),
      });
    }

    if (item.arrivalTimeUtc) {
      rows.push({
        label: this.ls.instant('map.fieldArrivedAt'),
        value: this.fmtTime(item.arrivalTimeUtc),
      });
    }

    if (item.status === CaseStatusEnum.Assigned) {
      rows.push({
        label: this.ls.instant('map.fieldEstTime'),
        value: item.etaMinutes ?? 0,
      });
    }

    return rows;
  }

  private async buildSurveyorRows(surveyor: Surveyor): Promise<SurveyorTableRow[]> {
    try {
      const result = await firstValueFrom(this.caseServices.GetCasesBySurveyorId(surveyor.id));

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rows = result.map((item: any) => ({
        id: item.id,
        caseNumber: item.caseNumber,
        status: item.status,
        caseType: item.caseType,
        createdDate: item.createdDate,
        city: this.ls.isRtl ? item.cityNameAr : item.cityNameEn,
        zone: this.ls.isRtl ? item.zoneNameAr : item.zoneNameEn,
        etaMinutes: item.etaMinutes,
        etaArrivalTime: item.etaArrivalTime ?? null,
        createdAt: item.registrationTimeUtc,
        assignmentTimeUtc: item.assignmentTimeUtc,
        isActive: false,
        latitude: item.latitude,
        longitude: item.longitude,
        travelMinutes: null as number | null,
        travelSeconds: null as number | null,
      }));

      // Mark the earliest-assigned Assigned case as active
      const assignedRows = rows.filter((r) => r.status === CaseStatusEnum.Assigned);
      if (assignedRows.length > 0) {
        const nearest = assignedRows.reduce((earliest, r) => {
          const itemTime = r.assignmentTimeUtc ? new Date(r.assignmentTimeUtc).getTime() : Infinity;
          const minTime = earliest.assignmentTimeUtc
            ? new Date(earliest.assignmentTimeUtc).getTime()
            : Infinity;
          return itemTime < minTime ? r : earliest;
        });
        nearest.isActive = true;
      }

      return rows;
    } catch (error) {
      console.error('Error fetching surveyor cases', error);
      return [];
    }
  }

  private fmtTime(iso: string | null | undefined): any {
    if (!iso) {
      return '-';
    }

    try {
    

const utcDate = new Date(iso.includes('Z') ? iso : iso + 'Z');
return this.datePipe.transform(utcDate, 'dd MMM yyyy HH:mm')
    } catch {
      return '-';
    }
  }

  private refreshPopupPosition(): void {
    if (!this.activeMarkerId) {
      return;
    }

    const position =
      this.caseMarkers.getPosition(this.activeMarkerId) ??
      this.surveyorMarkers.getPosition(this.activeMarkerId);

    if (position) {
      this.popupTracker.update(position);
    }
  }

  private fetchActiveEta(surveyor: Surveyor, requestId: number): void {
    const activeRow = this.surveyorTableData.find((r) => r.isActive);
    if (!activeRow?.latitude || !activeRow?.longitude) return;
    if (!surveyor.latitude || !surveyor.longitude) return;

    const service = new google.maps.DistanceMatrixService();
    service.getDistanceMatrix(
      {
        origins: [new google.maps.LatLng(surveyor.latitude, surveyor.longitude)],
        destinations: [new google.maps.LatLng(activeRow.latitude, activeRow.longitude)],
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (response, status) => {
        if (requestId !== this.popupRequestSeq) return;
        if (status !== google.maps.DistanceMatrixStatus.OK) return;
        const seconds = response?.rows?.[0]?.elements?.[0]?.duration?.value;
        if (seconds != null) {
          const adjusted = Math.max(0, seconds - 10);
          activeRow.travelMinutes = Math.floor(adjusted / 60);
          activeRow.travelSeconds = adjusted % 60;
          this.startEtaCountdown(activeRow);
        }
      },
    );
  }

  private startEtaCountdown(row: SurveyorTableRow): void {
    this.clearEtaCountdown();
    this.etaCountdownInterval = setInterval(() => {
      if (row.travelSeconds !== null && row.travelSeconds > 0) {
        row.travelSeconds--;
      } else if (row.travelMinutes !== null && row.travelMinutes > 0) {
        row.travelMinutes--;
        row.travelSeconds = 59;
      }
    }, 1_000);
  }

  private clearEtaCountdown(): void {
    if (this.etaCountdownInterval !== null) {
      clearInterval(this.etaCountdownInterval);
      this.etaCountdownInterval = null;
    }
  }
}

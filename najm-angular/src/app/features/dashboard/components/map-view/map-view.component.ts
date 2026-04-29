import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    OnDestroy,
    Output,
    TemplateRef,
    ViewChild,
    inject,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { Subscription, firstValueFrom } from "rxjs";
import { ApiService } from "../../../../core/api.service";
import { AuthService } from "../../../../core/auth.service";
import { GoogleMapsService } from "../../../../core/google-maps.service";
import { LanguageService } from "../../../../core/language.service";
import { ConnectionStateService } from "../../../../core/services/connection-state.service";
import { StateFacade } from "../../../../core/state.facade";
import { LatLongCoordinate, Surveyor, CaseItem, CaseStatusEnum, SurveyorStatusEnum, CaseTypeEnum } from "../../../../shared/models/domain.models";
import { CASE_STATUS_TO_ICON, AssignStatus } from "../../../../shared/constants/case-status.map";
import { UIHelper } from "../../../../shared/ui-helpers/uiHelpers";
import { SURVEYOR_STATUS_MAP } from "../../../../shared/constants/surveyor-status.map";
import { TranslatePipe } from "../../../../shared/pipes/translate.pipe";
import { ModelService } from "../../../../ui-system/model/model.service";
import {TableColumn } from "../../../../ui-system/shared-table.component";
import { AvailableSurveyorsComponent } from "../../../surveyors/components/available-surveyors/available-surveyors.component";
import { MapCaseMarkerService } from "../../services/map-case-marker.service";
import { MapIconService } from "../../services/map-icon.service";
import { MapPopupTrackerService } from "../../services/map-popup-tracker.service";
import { MapRouteService } from "../../services/map-route.service";
import { MapSurveyorMarkerService } from "../../services/map-surveyor-marker.service";
import { LegendTabComponent } from "../legend/legend-tab.component";


@Component({
    selector: "app-map-view",
    standalone: true,
    imports: [CommonModule, LegendTabComponent, TranslatePipe],
    providers: [
        MapIconService,
        MapRouteService,
        MapCaseMarkerService,
        MapSurveyorMarkerService,
        MapPopupTrackerService,
    ],
    templateUrl: "./map-view.component.html",
    styleUrl: "./map-view.component.css",
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
    private readonly auth = inject(AuthService);
    readonly state = inject(StateFacade);
    private readonly apiService = inject(ApiService);
    public connection: ConnectionStateService = inject(ConnectionStateService);
    readonly ls = inject(LanguageService);

    private readonly mapsService = inject(GoogleMapsService);
    private readonly modal = inject(ModelService);
    private readonly caseMarkers = inject(MapCaseMarkerService);
    private readonly surveyorMarkers = inject(MapSurveyorMarkerService);
    private readonly routes = inject(MapRouteService);
    private readonly popupTracker = inject(MapPopupTrackerService);
    activeEtaMinutes: number | null = null;
    private etaCountdownInterval: ReturnType<typeof setInterval> | null = null;

    @ViewChild("mapHost", { static: true })
    private readonly mapHost!: ElementRef<HTMLDivElement>;

    @ViewChild("mapWrapper", { static: true })
    private readonly mapWrapper!: ElementRef<HTMLDivElement>;

    @ViewChild("popupHost", { static: true })
    private readonly popupHost!: ElementRef<HTMLDivElement>;

    @ViewChild("caseStatusTpl", { static: true })
    statusTpl!: TemplateRef<any>;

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
    private popupLoadedSurveyorId: string | null = null;
    private popupRequestSeq = 0;
    private _surveyors: Surveyor[] = [];
    private _cases: CaseItem[] = [];
    private _latLongCoordinate: LatLongCoordinate = { lat: 24.7136, long: 46.6753 };

    public caseStatusEnum = CaseStatusEnum;
    public surveyorStatusEnum = SurveyorStatusEnum;
    SURVEYOR_STATUS_MAP = SURVEYOR_STATUS_MAP;
    readonly UIHelper = UIHelper;
    getCaseStatusFn = UIHelper.getCaseStatusClass;
    getCaseStatusLabel = CASE_STATUS_TO_ICON;
    AssignStatus = AssignStatus;

    popupVisible = false;
    popupX = 0;
    popupY = 0;
    popupType: "case" | "surveyor" | null = null;
    selectedCase: CaseItem | null = null;
    selectedSurveyor: Surveyor | null = null;
    caseFields: Array<{ label: string; value: string | number }> = [];
    surveyorTableColumns: TableColumn<any>[] = [];
    surveyorTableData: Array<any> = [];

    private activeMarkerId: string | null = null;

    get statusLabelMap(): Record<string, string> {
        return {
            connected: this.ls.instant("map.liveEnabled"),
            connecting: this.ls.instant("map.liveReconnecting"),
            disconnected: this.ls.instant("map.liveDisabled"),
        };
    }

    statusClassMap: Record<string, string> = {
        connected: "success",
        connecting: "warning",
        disconnected: "danger",
    };

    statusBorderClassMap: Record<string, string> = {
        connected: "border-emerald-500",
        connecting: "border-yellow-500",
        disconnected: "border-red-500",
    };

    private readonly fullscreenChangeHandler = (): void => {
        const fsEl = document.fullscreenElement ?? (document as any).webkitFullscreenElement;
        if (fsEl) {
            fsEl.appendChild(this.popupHost.nativeElement);
            this.mapHost.nativeElement.classList.add("fs-active");
        } else {
            this.mapWrapper.nativeElement.appendChild(this.popupHost.nativeElement);
            this.mapHost.nativeElement.classList.remove("fs-active");
        }

        window.setTimeout(() => this.refreshPopupPosition(), 200);
    };

    private readonly onResize = (): void => {
        if (!this.map) {
            return;
        }

        google.maps.event.trigger(this.map, "resize");
        window.setTimeout(() => this.refreshPopupPosition(), 100);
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
            mapId: "najm-geolocator",
        });

        this.routes.init(this.map);
        this.caseMarkers.init(this.map, (item, position) =>
            this.openPopup(item.id, position, "case", item),
        );
        this.surveyorMarkers.init(this.map, {
            onMarkerClick: (surveyor, position) =>
                this.openPopup(surveyor.id, position, "surveyor", surveyor),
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

        this.mapClickListener = this.map.addListener("click", () => this.closePopup());
        window.addEventListener("resize", this.onResize);
        document.addEventListener("fullscreenchange", this.fullscreenChangeHandler);
        document.addEventListener("webkitfullscreenchange", this.fullscreenChangeHandler);

        this.focusMap(this._latLongCoordinate);
        this.renderSurveyors();
        this.renderCases();
        this.buildSurveyorColumns();

        this.langSub = this.ls.translations$.subscribe(() => {
            this.buildSurveyorColumns();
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
        this.mapClickListener?.remove();
        window.removeEventListener("resize", this.onResize);
        document.removeEventListener("fullscreenchange", this.fullscreenChangeHandler);
        document.removeEventListener("webkitfullscreenchange", this.fullscreenChangeHandler);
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

    caseColor(type: number, status: number): string {
        const colors: Record<number, Record<number, string>> = {
            1: {
                1: "#edb623",
                2: "#1f88e9",
                3: "#6a4ade",
                4: "#33835c",
                5: "#ef4444",
                6: "#333333",
            },
            2: {
                1: "#d946ef",
                2: "#3b82f6",
                3: "#8b5cf6",
                4: "#10b981",
                5: "#6b7280",
            },
        };

        return colors[type]?.[status] ?? "#333333";
    }

    surveyorColor(status: number): string {
        const colors: Record<number, string> = {
            1: "#16a34a",
            2: "#dc2626",
            3: "#d97706",
        };

        return colors[status] ?? "#6b7280";
    }

    getSurveyorStatus(status: number): string {
        const keyMap: Record<number, string> = {
            1: "surveyors.statusActive",
            2: "surveyors.statusOffline",
            3: "surveyors.statusOnBreak",
        };

        return this.ls.instant(keyMap[status] ?? "surveyors.unknown");
    }

    getCaseStatusText(status: number): string {
        const keyMap: Record<number, string> = {
            1: "cases.statusRegistered",
            2: "cases.statusAssigned",
            3: "cases.statusArrived",
            4: "cases.statusClosed",
            5: "cases.statusRejected",
            6: "cases.statusDuplicate",
        };

        return this.ls.instant(keyMap[status] ?? "cases.typeUnknown");
    }

    async assignToCase(selectedCase: CaseItem, assign: number): Promise<void> {
        const title = `${this.ls.instant(
            assign === this.AssignStatus.Assign ? "map.assignTitle" : "map.reassignTitle",
        )} ${selectedCase.caseNumber}`;
        const modalRef = this.modal.open({
            title,
            component: AvailableSurveyorsComponent,
            size: "xl",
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

    trackByCaseNumber(_index: number, item: any): string {
        return item.caseNumber;
    }

    private focusMap(value: LatLongCoordinate): void {
        if (!this.map) {
            return;
        }

        const selectedSurveyorId = value.selectedSurveyorId || undefined;
        if (
            this.highlightedSurveyorId &&
            this.highlightedSurveyorId !== selectedSurveyorId
        ) {
            this.routes.removeRoute(this.highlightedSurveyorId);
        }

        this.highlightedSurveyorId = selectedSurveyorId;
        this.routes.setHighlightedSurveyorId(this.highlightedSurveyorId);
        this.surveyorMarkers.setTrackedSurveyorId(this.highlightedSurveyorId ?? null);

        if (selectedSurveyorId) {
            this.syncHighlightedRoute();
        }

        this.map.panTo({ lat: value.lat, lng: value.long });
        this.map.setZoom(selectedSurveyorId ? 16 : 13);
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

        this.caseMarkers.render(
            this._cases,
            this.activeMarkerId,
            (item, position) => {
                if (this.popupType !== "case" || this.activeMarkerId !== item.id) {
                    return;
                }

                this.selectedCase = item;
                this.caseFields = this.buildCaseFields(item);
                this.popupTracker.update(position);
            },
        );
    }

    private get activeSurveyorMarkerId(): string | null {
        return this.popupType === "surveyor" ? this.activeMarkerId : null;
    }

    private syncHighlightedRoute(): void {
        if (!this.highlightedSurveyorId) {
            return;
        }

        const surveyor = this._surveyors.find((item) => item.id === this.highlightedSurveyorId);
        if (!surveyor) {
            this.routes.removeRoute(this.highlightedSurveyorId);
            return;
        }

        this.routes.syncSurveyorRoute(
            surveyor,
            this.getCaseBySurveyor(surveyor.id),
            () => this.surveyorMarkers.getPosition(surveyor.id),
            (bearing) => this.surveyorMarkers.setMarkerRotation(surveyor.id, bearing),
        );

        const position = this.surveyorMarkers.getPosition(surveyor.id);
        if (position) {
            this.routes.updateSurveyorRoutePosition(surveyor.id, position);
        }
    }

    private updateHighlightedRoutePosition(
        surveyorId: string,
        position: google.maps.LatLng,
    ): void {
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
        this.surveyorMarkers.setActiveSurveyorId(null);
    }

    private async openPopup(
        id: string,
        latLng: google.maps.LatLng,
        type: "case" | "surveyor",
        data: CaseItem | Surveyor,
    ): Promise<void> {
        if (!this.map) {
            return;
        }

        const requestId = ++this.popupRequestSeq;
        this.closePopup(false);
        this.activeMarkerId = id;
        this.popupType = type;
        this.surveyorMarkers.setActiveSurveyorId(type === "surveyor" ? id : null);

        if (type === "case") {
            await this.loadCasePopup(data as CaseItem, requestId);
        } else {
            await this.loadSurveyorPopup(data as Surveyor, id, requestId);
        }

        if (requestId !== this.popupRequestSeq) {
            return;
        }

        this.popupVisible = true;
        this.popupTracker.open(this.map, latLng, (x, y) => {
            this.popupX = x;
            this.popupY = y;
        });
    }

    private async loadCasePopup(item: CaseItem, requestId: number): Promise<void> {
        this.selectedCase = item;

        try {
            const freshCase = await firstValueFrom(this.apiService.getCaseById(item.id));
            if (requestId !== this.popupRequestSeq) {
                return;
            }

            this.selectedCase = freshCase;
            this.caseFields = this.buildCaseFields(freshCase);
        } catch (error) {
            console.error("Error fetching case details", error);
            if (requestId === this.popupRequestSeq) {
                this.closePopup();
            }
        }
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

    private buildSurveyorColumns(): void {
        this.surveyorTableColumns = [
            { key: "caseNumber", label: this.ls.instant("map.colCaseNumber") },
            {
                key: "status",
                label: this.ls.instant("map.colStatus"),
                type: "custom",
                template: this.statusTpl,
            },
            { key: "caseType", label: this.ls.instant("map.colCaseType") },
            { key: "createdAt", label: this.ls.instant("map.colCreatedAt") },
            { key: "city", label: this.ls.instant("cases.city") },
            { key: "zone", label: this.ls.instant("cases.zone") },
            { key: "etaMinutes", label: this.ls.instant("map.colEstTime") },
        ];
    }

    private getCaseBySurveyor(surveyorId: string): CaseItem | undefined {
        const assigned = this._cases.filter(
            (item) =>
                item.assignedSurveyorId === surveyorId &&
                item.status === CaseStatusEnum.Assigned,
        );
        if (assigned.length === 0) return undefined;
        return assigned.reduce((earliest, item) => {
            const itemTime = item.assignmentTimeUtc ? new Date(item.assignmentTimeUtc).getTime() : Infinity;
            const minTime = earliest.assignmentTimeUtc ? new Date(earliest.assignmentTimeUtc).getTime() : Infinity;
            return itemTime < minTime ? item : earliest;
        });
    }

    private buildCaseFields(item: CaseItem): Array<{ label: string; value: string | number }> {
        const statusKey: Record<number, string> = {
            1: "cases.statusRegistered",
            2: "cases.statusAssigned",
            3: "cases.statusArrived",
            4: "cases.statusClosed",
            5: "cases.statusRejected",
            6: "cases.statusDuplicate",
        };
        const rows: Array<{ label: string; value: string | number }> = [
            {
                label: this.ls.instant("map.fieldStatus"),
                value: this.ls.instant(statusKey[item.status] ?? "cases.typeUnknown"),
            },
            {
                label: this.ls.instant("map.fieldType"),
                value: item.caseType === CaseTypeEnum.RMS
                    ? this.ls.instant("cases.typeRMS")
                    : this.ls.instant("cases.typeNormal"),
            },
            {
                label: this.ls.instant("map.fieldSurveyor"),
                value: item.assignedSurveyorName ?? item.assignedSurveyorId ?? "-",
            },
            {
                label: this.ls.instant("map.fieldCreatedAt"),
                value: this.fmtTime(item.createdTimeUtc || item.registrationTimeUtc),
            },
        ];

        if (item.assignmentTimeUtc) {
            rows.push({
                label: this.ls.instant("map.fieldAssignedAt"),
                value: this.fmtTime(item.assignmentTimeUtc),
            });
        }

        if (item.arrivalTimeUtc) {
            rows.push({
                label: this.ls.instant("map.fieldArrivedAt"),
                value: this.fmtTime(item.arrivalTimeUtc),
            });
        }

        if (item.status === CaseStatusEnum.Assigned) {
            rows.push({
                label: this.ls.instant("map.fieldEstTime"),
                value: item.etaMinutes ?? 0,
            });
        }

        return rows;
    }

    private async buildSurveyorRows(surveyor: Surveyor): Promise<any[]> {
        try {
            const result = await firstValueFrom(
                this.apiService.GetCasesBySurveyorId(surveyor.id),
            );

            const rows = result.map((item: any) => ({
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
            const assignedRows = rows.filter((r: any) => r.status === CaseStatusEnum.Assigned);
            if (assignedRows.length > 0) {
                const nearest = assignedRows.reduce((earliest: any, r: any) => {
                    const itemTime = r.assignmentTimeUtc ? new Date(r.assignmentTimeUtc).getTime() : Infinity;
                    const minTime = earliest.assignmentTimeUtc ? new Date(earliest.assignmentTimeUtc).getTime() : Infinity;
                    return itemTime < minTime ? r : earliest;
                });
                nearest.isActive = true;
            }

            return rows;
        } catch (error) {
            console.error("Error fetching surveyor cases", error);
            return [];
        }
    }

    private fmtTime(iso: string | null | undefined): string {
        if (!iso) {
            return "-";
        }

        try {
            return new Date(iso).toLocaleString("en-US", {
                year: "numeric",
                month: "short",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return "-";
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

    private startEtaCountdown(row: any): void {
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

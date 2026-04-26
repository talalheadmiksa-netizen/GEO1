import { AfterViewInit, Component, ElementRef, EventEmitter, Input, NgZone, OnDestroy, Output, TemplateRef, ViewChild, inject, } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MarkerClusterer, SuperClusterAlgorithm, type Cluster, type Renderer } from "@googlemaps/markerclusterer";
import { CaseItem, CaseStatusEnum, CaseTypeEnum, LatLongCoordinate, Surveyor, SurveyorStatusEnum, } from "../../models/domain.models";
import { GoogleMapsService } from "../../core/google-maps.service";
import { SURVEYOR_ICON_PATH, SURVEYOR_STATUS_MAP, SurveyorIconKey, } from "../../shared/constants/surveyor-status.map";
import { CASE_STATUS_TO_ICON, getCaseStatusClass, AssignStatus, getCaseIconPath } from "../../shared/constants/case-status.map";
import { SharedTableComponent, TableColumn, } from "../../ui-system/shared-table.component";
import { LegendTabComponent } from "../legend/legend-tab.component";
import { ModelService } from "../../ui-system/model/model.service";
import { AvailableSurveyorsComponent } from "../surveyors/available-surveyors/available-surveyors.component";
import { ApiService } from "../../core/api.service";
import { Subscription, firstValueFrom } from "rxjs";
import { UIHelper } from "../../shared/ui-helpers/uiHelpers";
import { StateFacade } from "../../core/state.facade";
import { createRotatingMarkerClass } from "./helpers/extensions";
import { SurveyorMarkerRef } from "./interfaces";
import { ConnectionStateService } from "../../core/services/connection-state.service";
import { LanguageService } from "../../core/language.service";
import { TranslatePipe } from "../../shared/pipes/translate.pipe";

type CoordTracker = google.maps.OverlayView & { dismiss(): void; updateLatLng(pos: google.maps.LatLng): void; };
type CoordTrackerCtor = new (pos: google.maps.LatLng, zone: NgZone, cb: (x: number, y: number) => void) => CoordTracker;



@Component({
    selector: "app-map-view",
    standalone: true,
    imports: [CommonModule, SharedTableComponent, LegendTabComponent, TranslatePipe],
    templateUrl: "./map-view.component.html",
    styleUrl: "./map-view.component.css"
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
    readonly state = inject(StateFacade);
    private readonly apiService = inject(ApiService);
    public connection: ConnectionStateService = inject(ConnectionStateService);
    readonly ls = inject(LanguageService);
    private langSub?: Subscription;
    @ViewChild("mapHost", { static: true })
    private readonly mapHost!: ElementRef<HTMLDivElement>;
    @ViewChild("mapWrapper", { static: true })
    private readonly mapWrapper!: ElementRef<HTMLDivElement>;
    @ViewChild("popupHost", { static: true })
    private readonly popupHost!: ElementRef<HTMLDivElement>;
    @ViewChild("caseStatusTpl", { static: true }) statusTpl!: TemplateRef<any>;
    private highlightedSurveyorId: string | undefined;
    private _surveyors: Surveyor[] = [];
    private _cases: CaseItem[] = [];
    private _latLongCoordinate: LatLongCoordinate = { lat: 24.7136, long: 46.6753 };

    @Input() set latLongCoordinate(value: LatLongCoordinate) {
        this._latLongCoordinate = value;
        let zoom = 13;
        if (this.map) {
            const newCenter = {
                lat: value.lat,
                lng: value.long,
            };
            if (this.highlightedSurveyorId && this.highlightedSurveyorId !== value.selectedSurveyorId) {
                this.removeRoute(this.highlightedSurveyorId);
            }
            this.highlightedSurveyorId = value.selectedSurveyorId;
            if (value.selectedSurveyorId) {
                let surveyor = this._surveyors.find(s => s.id == value.selectedSurveyorId);
                if (surveyor) {
                    this.syncSurveyorRoute(surveyor);
                    this.refreshAllRouteStyles();
                }
                zoom = 16;
            }
            this.map.panTo(newCenter);   // smooth move
            this.map.setZoom(zoom);        // optional (adjust as needed)
        }
        this.closePopup();
    }

    @Input() set surveyors(value: Surveyor[]) {
        this._surveyors = value;
        this.popupLoadedSurveyorId = null;
        this.renderSurveyors();
    }
    @Input() set cases(value: CaseItem[]) {
        this._cases = value;
        this.renderCases();
    }
    @Output() readonly caseAction = new EventEmitter<CaseItem>();
    private readonly mapsService = inject(GoogleMapsService);
    private readonly ngZone = inject(NgZone);
    private readonly ROUTE_COLOR = "#60A5FA"; // soft monitor blue
    private modal: ModelService = inject(ModelService)
    private routePolylines = new Map<string, google.maps.Polyline>();
    private routeCache = new Map<string, string>();


    get statusLabelMap(): Record<string, string> {
        return {
            connected: this.ls.instant('map.liveEnabled'),
            connecting: this.ls.instant('map.liveReconnecting'),
            disconnected: this.ls.instant('map.liveDisabled'),
        };
    }

statusClassMap: Record<string, string> = {
  connected: 'success',
  connecting: 'warning',
  disconnected: 'danger'
};

statusBorderClassMap: Record<string, string> = {
  connected: 'border-emerald-500',
  connecting: 'border-yellow-500',
  disconnected: 'border-red-500'
};
    private buildSvgIcon(url: string): google.maps.Icon {
        return {
            url,
            scaledSize: new google.maps.Size(32, 32),
        };
    }

    private map?: google.maps.Map;
    private directionsRenderer!: google.maps.DirectionsRenderer;
    private directionsService!: google.maps.DirectionsService;
    private readonly surveyorMarkers = new Map<string, SurveyorMarkerRef>();
    private surveyorClusterProjection?: google.maps.OverlayView;
    private surveyorClusterIdleListener?: google.maps.MapsEventListener;
    private readonly surveyorClusterMarkers = new Map<string, google.maps.Marker>();
    private readonly surveyorClusterMembers = new Map<string, string[]>();
    private surveyorClusterRenderTimer: number | null = null;
    private readonly SURVEYOR_CLUSTER_RENDER_DELAY_MS = 120;
    private readonly SURVEYOR_CLUSTER_GRID_SIZE_PX = 72;
    private readonly SURVEYOR_CLUSTER_MAX_ZOOM = 15;
    private RotatingMarkerClass?: ReturnType<typeof createRotatingMarkerClass>;
    private readonly routePaths = new Map<string, google.maps.LatLng[]>();
    private readonly caseMarkers = new Map<string, google.maps.Marker>();
    private caseClusterer?: MarkerClusterer;
    private readonly lastRouteOrigin = new Map<string, { lat: number; lng: number }>();
    private mapClickListener?: google.maps.MapsEventListener;
    private TrackerClass?: CoordTrackerCtor;
    private activeTracker: CoordTracker | null = null;
    private readonly fullscreenChangeHandler = (): void => {
        this.ngZone.run(() => {
            const fsEl = document.fullscreenElement ?? (document as any).webkitFullscreenElement;
            if (fsEl) {
                fsEl.appendChild(this.popupHost.nativeElement);
                this.mapHost.nativeElement.classList.add('fs-active');
            } else {
                this.mapWrapper.nativeElement.appendChild(this.popupHost.nativeElement);
                this.mapHost.nativeElement.classList.remove('fs-active');
            }
            setTimeout(() => this.refreshPopupPosition(), 200);
        });
    };
    public caseStatusEnum = CaseStatusEnum;
    public surveyorStatusEnum = SurveyorStatusEnum;
    SURVEYOR_STATUS_MAP = SURVEYOR_STATUS_MAP;
    getCaseStatusFn = getCaseStatusClass;
    getCaseStatusLabel = CASE_STATUS_TO_ICON;
    AssignStatus = AssignStatus;
    popupVisible = false;
    popupX = 0;
    popupY = 0;
    popupType: "case" | "surveyor" | null = null;
    selectedCase: CaseItem | null = null;
    selectedSurveyor: Surveyor | null = null;
    private activeMarkerId: string | null = null;
    caseFields: Array<{ label: string; value: string | number }> = [];
    surveyorTableColumns: TableColumn<any>[] = [];
    surveyorTableData: Array<any> = [];


    ngOnDestroy(): void {
        this.langSub?.unsubscribe();
        this.closePopup();
        if (this.surveyorClusterRenderTimer !== null) {
            window.clearTimeout(this.surveyorClusterRenderTimer);
            this.surveyorClusterRenderTimer = null;
        }
        this.caseClusterer?.clearMarkers();
        this.caseClusterer?.setMap(null);
        this.caseClusterer = undefined;
        this.caseMarkers.forEach(m => m.setMap(null));
        this.caseMarkers.clear();
        this.clearSurveyorClusterMarkers();
        this.surveyorClusterProjection?.setMap(null);
        this.surveyorClusterProjection = undefined;
        this.surveyorClusterIdleListener?.remove();
        this.surveyorClusterIdleListener = undefined;
        this.surveyorMarkers.forEach(m => m.setMap(null));
        this.surveyorMarkers.clear();
        this.routePaths.clear();
        this.lastDestination?.clear();
        this.lastRouteOrigin.clear();
        this.mapClickListener?.remove();
        window.removeEventListener('resize', this.onResize);
        document.removeEventListener('fullscreenchange', this.fullscreenChangeHandler);
        document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
    }
    async ngAfterViewInit(): Promise<void> {
        await this.mapsService.load();

        this.TrackerClass = this.buildTrackerClass();
        this.RotatingMarkerClass = createRotatingMarkerClass();

        this.map = new google.maps.Map(this.mapHost.nativeElement, {
            center: { lat: this._latLongCoordinate.lat, lng: this._latLongCoordinate.long },
            zoom: 13,
            mapId: "najm-geolocator",
        });
        this.surveyorClusterProjection = this.createSurveyorClusterProjection();
        this.surveyorClusterProjection.setMap(this.map);
        this.surveyorClusterIdleListener = this.map.addListener("idle", () =>
            this.scheduleSurveyorClusterRender(true)
        );
        this.directionsService = new google.maps.DirectionsService();
        this.directionsRenderer = new google.maps.DirectionsRenderer({
            map: this.map, // attach it to the map
        });
        this.directionsRenderer.setOptions({
            suppressMarkers: true,
            preserveViewport: true,
            polylineOptions: {
                strokeColor: "#2563eb",
                strokeOpacity: 0.8,
                strokeWeight: 5,
            },
        });
        this.mapClickListener = this.map.addListener("click", () =>
            this.closePopup()
        );
        window.addEventListener('resize', this.onResize);
        document.addEventListener('fullscreenchange', this.fullscreenChangeHandler);
        document.addEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);

        this.renderSurveyors();
        this.renderCases();

        this.buildSurveyorColumns();
        this.langSub = this.ls.translations$.subscribe(() => {
            this.buildSurveyorColumns();
            this.caseClusterer?.render();
            this.scheduleSurveyorClusterRender(true);
        });
    }

    private buildSurveyorColumns(): void {
        this.surveyorTableColumns = [
            { key: "caseNumber", label: this.ls.instant('map.colCaseNumber') },
            {
                key: "status",
                label: this.ls.instant('map.colStatus'),
                type: "custom",
                template: this.statusTpl,
            },
            { key: "caseType", label: this.ls.instant('map.colCaseType') },
            { key: "createdAt", label: this.ls.instant('map.colCreatedAt') },
            { key: "city", label: this.ls.instant('cases.city') },
            { key: "zone", label: this.ls.instant('cases.zone') },
            { key: "etaMinutes", label: this.ls.instant('map.colEstTime') },
        ];
    }
    private isCaseActiveForRouting(c: CaseItem | undefined): boolean {
        if (!c) return false;

        return ![
            CaseStatusEnum.Closed,
            CaseStatusEnum.Rejected,
            CaseStatusEnum.Arrived,
        ].includes(c.status);
    }
    private syncSurveyorRoute(s: Surveyor): void {
        const assignedCase = this.getCaseBySurveyor(s.id);

        if (!this.isCaseActiveForRouting(assignedCase)) {
            this.removeRoute(s.id);
            this.lastDestination.delete(s.id);
            return;
        }

        const destKey = `${assignedCase!.latitude},${assignedCase!.longitude}`;
        const lastDest = this.lastDestination.get(s.id);
        const lastOrigin = this.lastRouteOrigin.get(s.id);

        const destChanged = lastDest !== destKey;
        const movedFarEnough = !lastOrigin ||
            this.distanceMeters(lastOrigin.lat, lastOrigin.lng, s.latitude, s.longitude) > 50;

        if (!destChanged && !movedFarEnough) return;

        this.lastDestination.set(s.id, destKey);
        this.lastRouteOrigin.set(s.id, { lat: s.latitude, lng: s.longitude });

        this.drawRoute(
            s.id,
            { lat: s.latitude, lng: s.longitude },
            { lat: assignedCase!.latitude, lng: assignedCase!.longitude }
        );
    }

    private distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    private removeRoute(surveyorId: string): void {
        const route = this.routePolylines.get(surveyorId);
        if (route) {
            route.setMap(null);
            this.routePolylines.delete(surveyorId);
            this.routeCache.delete(surveyorId);
        }
        this.routePaths.delete(surveyorId);
        this.lastRouteOrigin.delete(surveyorId);
    }

    private extractPath(result: google.maps.DirectionsResult): google.maps.LatLng[] {
        const route = result.routes[0];
        const path: google.maps.LatLng[] = [];

        for (const leg of route.legs) {
            for (const step of leg.steps) {
                path.push(...step.path);
            }
        }

        return path;
    }
    private drawRoute(id: string, origin: google.maps.LatLngLiteral, destination: google.maps.LatLngLiteral) {
        if (!this.map) return;
        const newKey = `${origin.lat},${origin.lng}->${destination.lat},${destination.lng}`;
        if (this.routeCache.get(id) === newKey) return;

        this.routeCache.set(id, newKey);

        this.directionsService.route(
            {
                origin,
                destination,
                travelMode: google.maps.TravelMode.DRIVING,
            },
            (result, status) => {
                if (status !== "OK" || !result) return;

                const path = this.extractPath(result);
                this.routePaths.set(id, path);

                let polyline = this.routePolylines.get(id);

                if (!polyline) {
                    polyline = new google.maps.Polyline({
                        path,
                        strokeColor: this.ROUTE_COLOR,
                        strokeOpacity: 0.75,
                        strokeWeight: 5,
                        geodesic: true,
                        map: this.map!,
                    });

                    this.routePolylines.set(id, polyline);
                } else {
                    polyline.setPath(path);
                }

                this.applyRouteStyle(id, polyline);

                // Rotate the car marker to face the route direction
                const sm = this.surveyorMarkers.get(id);
                if (sm) {
                    const bearing = this.getSurveyorBearing(id, sm.getPosition());
                    if (bearing !== null) sm.setRotation(bearing);
                }
            }
        );
    }
    private applyRouteStyle(id: string, polyline: google.maps.Polyline): void {
        const isHighlighted = this.highlightedSurveyorId === id;

        polyline.setOptions({
            strokeColor: isHighlighted ? "#22c55e" : this.ROUTE_COLOR,
            strokeOpacity: isHighlighted ? 0.8 : 0.6,
            strokeWeight: isHighlighted ? 4 : 4,
        });
    }
    public resetAllRouteColors(): void {
        const defaultStyle = {
            strokeColor: this.ROUTE_COLOR,
            strokeOpacity: 0.6,
            strokeWeight: 4,
        };

        this.routePolylines.forEach((polyline) => {
            polyline.setOptions(defaultStyle);
        });
    }
    private refreshAllRouteStyles(): void {
        this.routePolylines.forEach((polyline, id) => {
            this.applyRouteStyle(id, polyline);
        });
    }
    private computeBearing(from: google.maps.LatLng, to: google.maps.LatLng): number {
        const lat1 = (from.lat() * Math.PI) / 180;
        const lat2 = (to.lat() * Math.PI) / 180;
        const dLng = ((to.lng() - from.lng()) * Math.PI) / 180;
        const y = Math.sin(dLng) * Math.cos(lat2);
        const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
        return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    }

    private findNearestPathIndex(path: google.maps.LatLng[], pos: google.maps.LatLng): number {
        let nearest = 0;
        let minDistSq = Infinity;
        const lat = pos.lat();
        const lng = pos.lng();
        for (let i = 0; i < path.length; i++) {
            const dlat = path[i].lat() - lat;
            const dlng = path[i].lng() - lng;
            const dSq = dlat * dlat + dlng * dlng;
            if (dSq < minDistSq) { minDistSq = dSq; nearest = i; }
        }
        return nearest;
    }

    private getSurveyorBearing(surveyorId: string, pos: google.maps.LatLng): number | null {
        const path = this.routePaths.get(surveyorId);
        if (!path || path.length < 2) return null;
        const nearestIdx = this.findNearestPathIndex(path, pos);
        const nextIdx = Math.min(nearestIdx + 1, path.length - 1);
        if (nearestIdx === nextIdx) return null;
        return this.computeBearing(path[nearestIdx], path[nextIdx]);
    }

    private onResize = () => { if (!this.map) return; google.maps.event.trigger(this.map, 'resize'); setTimeout(() => { this.refreshPopupPosition(); }, 100); };
    private buildTrackerClass(): CoordTrackerCtor {
        return class extends google.maps.OverlayView {
            private readonly anchor: HTMLDivElement;

            constructor(
                private latLng: google.maps.LatLng,
                private readonly zone: NgZone,
                private readonly onCoords: (x: number, y: number) => void,
            ) {
                super();
                this.anchor = document.createElement("div");
                this.anchor.style.cssText =
                    "position:absolute;width:0;height:0;overflow:visible;";
            }

            override onAdd(): void {
                this.getPanes()!.floatPane.appendChild(this.anchor);
            }

            override draw(): void {
                const projection = this.getProjection();
                if (!projection) return;
                const pt = projection.fromLatLngToContainerPixel(this.latLng);
                if (pt)
                    this.zone.run(() =>
                        this.onCoords(Math.round(pt.x), Math.round(pt.y)),
                    );
            }

            override onRemove(): void {
                this.anchor.parentNode?.removeChild(this.anchor);
            }

            // Called when the underlying marker moves (real-time update).
            updateLatLng(pos: google.maps.LatLng): void {
                this.latLng = pos;
                this.draw();
            }

            dismiss(): void {
                this.setMap(null);
            }
        } as unknown as CoordTrackerCtor;
    }
    private lastDestination = new Map<string, string>();
    private closePopup(): void {
        this.activeTracker?.dismiss();
        this.activeTracker = null;
        this.activeMarkerId = null;
        this.popupVisible = false;
        this.popupType = null;
        this.selectedCase = null;
        this.selectedSurveyor = null;

    }
    private getCaseBySurveyor(surveyorId: string): CaseItem | undefined {
        return this._cases.find(c => c.assignedSurveyorId === surveyorId && c.status == this.caseStatusEnum.Assigned);
    }
    private popupLoadedSurveyorId: string | null = null;

    private async openPopup(
        id: string,
        latLng: google.maps.LatLng,
        type: "case" | "surveyor",
        data: CaseItem | Surveyor,
    ): Promise<void> {
        if (!this.map || !this.TrackerClass) return;
        this.closePopup();

        this.activeMarkerId = id;
        this.popupType = type;
        if (type === "case") {
            this.selectedCase = data as CaseItem;
            try {
                this.selectedCase = await firstValueFrom(this.apiService.getCaseById(this.selectedCase.id));
                this.caseFields = this.buildCaseFields(this.selectedCase);

            } catch (error) {
                console.error('Error fetching surveyor cases', error);
                return;
            }

        } else {
            this.selectedSurveyor = data as Surveyor;
            const surveyor = data as Surveyor;

            if (this.popupLoadedSurveyorId !== id) {
                this.popupLoadedSurveyorId = id;
                this.surveyorTableData = await this.buildSurveyorRows(surveyor);
            }
        }
        this.popupVisible = true;

        this.activeTracker = new this.TrackerClass(latLng, this.ngZone, (x, y) => {
            this.popupX = x;
            this.popupY = y;
        });
        this.activeTracker.setMap(this.map);
    }
    caseColor(type: number, status: number): string {
        const colors: Record<number, Record<number, string>> = {
            1: { // NORMAL
                1: "#edb623",
                2: "#1f88e9",
                3: "#6a4ade",
                4: "#33835c",
                5: "#ef4444",
                6: "#333333",
            },
            2: { // RMS
                1: "#d946ef",
                2: "#3b82f6",
                3: "#8b5cf6",
                4: "#10b981",
                5: "#6b7280",
            }
        };

        return colors[type]?.[status] ?? "#333333";
    }
    surveyorColor(status: number): string {
        const m: Record<number, string> = {
            1: "#16a34a",
            2: "#dc2626",
            3: "#d97706",
        };
        return m[status] ?? "#6b7280";
    }
    onCaseAction(): void {
        if (this.selectedCase) this.caseAction.emit(this.selectedCase);
    }

    private buildCaseFields(c: CaseItem): Array<{ label: string; value: string | number }> {
        const statusKey: Record<number, string> = {
            1: 'cases.statusRegistered',
            2: 'cases.statusAssigned',
            3: 'cases.statusArrived',
            4: 'cases.statusClosed',
            5: 'cases.statusRejected',
            6: 'cases.statusDuplicate',
        };
        const rows: Array<{ label: string; value: string | number }> = [
            { label: this.ls.instant('map.fieldStatus'), value: this.ls.instant(statusKey[c.status] ?? 'cases.typeUnknown') },
            {
                label: this.ls.instant('map.fieldType'),
                value: c.caseType === CaseTypeEnum.RMS ? this.ls.instant('cases.typeRMS') : this.ls.instant('cases.typeNormal'),
            },
            { label: this.ls.instant('map.fieldSurveyor'), value: c.assignedSurveyorName ?? c.assignedSurveyorId ?? '—' },
            { label: this.ls.instant('map.fieldCreatedAt'), value: this.fmtTime(c.createdTimeUtc || c.registrationTimeUtc) },
        ];
        if (c.assignmentTimeUtc)
            rows.push({ label: this.ls.instant('map.fieldAssignedAt'), value: this.fmtTime(c.assignmentTimeUtc) });
        if (c.arrivalTimeUtc)
            rows.push({ label: this.ls.instant('map.fieldArrivedAt'), value: this.fmtTime(c.arrivalTimeUtc) });
        if (c.status === CaseStatusEnum.Assigned)
            rows.push({ label: this.ls.instant('map.fieldEstTime'), value: c.etaMinutes ?? 0 });
        return rows;
    }
    private async buildSurveyorRows(s: Surveyor): Promise<any[]> {
        try {
            const res = await firstValueFrom(
                this.apiService.GetCasesBySurveyorId(s.id)
            );
            // map API response to your UI format if needed
            var data = res.map((item: any) => ({
                caseNumber: item.caseNumber,
                status: item.status,
                caseType: UIHelper.getCaseTypeText(item.caseType),
                createdDate: item.createdDate,
                city: item.cityNameEn,
                zone: item.zoneNameEn,
                etaMinutes: item.etaMinutes,
                createdAt: item.registrationTimeUtc,
            }));
            return data;

        } catch (error) {
            console.error('Error fetching surveyor cases', error);
            return [];
        }
    }
    private fmtTime(iso: string | null | undefined): string {
        if (!iso) return "—";

        try {
            return new Date(iso).toLocaleString("en-US", {
                year: "numeric",
                month: "short", // Apr
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
            });
        } catch {
            return "—";
        }
    }
    private readonly relaxedClusterClick = (_event: google.maps.MapMouseEvent, cluster: Cluster, map: google.maps.Map): void => {
        const currentZoom = map.getZoom() ?? 13;
        const maxNextZoom = Math.min(currentZoom + 2, 15);

        if (cluster.bounds) {
            google.maps.event.addListenerOnce(map, "idle", () => {
                const zoom = map.getZoom();
                if (zoom !== undefined && zoom > maxNextZoom) {
                    map.setZoom(maxNextZoom);
                }
            });
            map.fitBounds(cluster.bounds, 96);
            return;
        }

        map.panTo(cluster.position);
        map.setZoom(maxNextZoom);
    };

    private createSurveyorClusterProjection(): google.maps.OverlayView {
        return new class extends google.maps.OverlayView {
            override onAdd(): void { }
            override draw(): void { }
            override onRemove(): void { }
        }();
    }

    private scheduleSurveyorClusterRender(immediate = false): void {
        if (!this.map) return;

        if (immediate) {
            if (this.surveyorClusterRenderTimer !== null) {
                window.clearTimeout(this.surveyorClusterRenderTimer);
                this.surveyorClusterRenderTimer = null;
            }
            this.renderSurveyorClusters();
            return;
        }

        if (this.surveyorClusterRenderTimer !== null) return;

        this.surveyorClusterRenderTimer = window.setTimeout(() => {
            this.surveyorClusterRenderTimer = null;
            this.renderSurveyorClusters();
        }, this.SURVEYOR_CLUSTER_RENDER_DELAY_MS);
    }

    private clearSurveyorClusterMarkers(): void {
        this.surveyorClusterMarkers.forEach(marker => {
            google.maps.event.clearInstanceListeners(marker);
            marker.setMap(null);
        });
        this.surveyorClusterMarkers.clear();
        this.surveyorClusterMembers.clear();
        this.surveyorMarkers.forEach(marker => marker.setVisible(true));
    }

    private renderSurveyorClusters(): void {
        if (!this.map) return;

        const projection = this.surveyorClusterProjection?.getProjection();
        const zoom = this.map.getZoom() ?? 13;

        if (!projection || zoom >= this.SURVEYOR_CLUSTER_MAX_ZOOM) {
            this.clearSurveyorClusterMarkers();
            return;
        }

        const buckets = new Map<string, Array<{ id: string; position: google.maps.LatLng }>>();

        this.surveyorMarkers.forEach((marker, id) => {
            const point = projection.fromLatLngToDivPixel(marker.getPosition());
            if (!point) return;

            const key = `${Math.floor(point.x / this.SURVEYOR_CLUSTER_GRID_SIZE_PX)}:${Math.floor(point.y / this.SURVEYOR_CLUSTER_GRID_SIZE_PX)}`;
            const bucket = buckets.get(key) ?? [];
            bucket.push({ id, position: marker.getPosition() });
            buckets.set(key, bucket);
        });

        const nextClusterKeys = new Set<string>();
        const hiddenSurveyorIds = new Set<string>();

        buckets.forEach(bucket => {
            if (bucket.length <= 1) return;

            const ids = bucket.map(item => item.id).sort();
            const key = ids.join("|");
            const position = this.averageLatLng(bucket.map(item => item.position));
            nextClusterKeys.add(key);
            ids.forEach(id => hiddenSurveyorIds.add(id));
            this.upsertSurveyorClusterMarker(key, ids, position);
        });

        this.surveyorMarkers.forEach((marker, id) => {
            marker.setVisible(!hiddenSurveyorIds.has(id));
        });

        for (const [key, marker] of this.surveyorClusterMarkers.entries()) {
            if (!nextClusterKeys.has(key)) {
                google.maps.event.clearInstanceListeners(marker);
                marker.setMap(null);
                this.surveyorClusterMarkers.delete(key);
                this.surveyorClusterMembers.delete(key);
            }
        }
    }

    private averageLatLng(positions: google.maps.LatLng[]): google.maps.LatLng {
        const totals = positions.reduce(
            (acc, pos) => ({ lat: acc.lat + pos.lat(), lng: acc.lng + pos.lng() }),
            { lat: 0, lng: 0 }
        );

        return new google.maps.LatLng(
            totals.lat / positions.length,
            totals.lng / positions.length
        );
    }

    private upsertSurveyorClusterMarker(key: string, ids: string[], position: google.maps.LatLng): void {
        if (!this.map) return;

        const count = ids.length;
        const title = `${count} ${this.ls.instant("nav.surveyors") || "Surveyors"}`;
        let marker = this.surveyorClusterMarkers.get(key);
        this.surveyorClusterMembers.set(key, ids);

        if (!marker) {
            marker = new google.maps.Marker({
                map: this.map,
                position,
                icon: this.buildSurveyorClusterIcon(count),
                title,
                optimized: true,
                zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count,
            });
            marker.addListener("click", () => this.zoomToSurveyorCluster(key));
            this.surveyorClusterMarkers.set(key, marker);
            return;
        }

        marker.setPosition(position);
        marker.setIcon(this.buildSurveyorClusterIcon(count));
        marker.setTitle(title);
        marker.setZIndex(Number(google.maps.Marker.MAX_ZINDEX) + count);
        if (!marker.getMap()) marker.setMap(this.map);
    }

    private buildSurveyorClusterIcon(count: number): google.maps.Icon {
        const countText = count > 999 ? "999+" : String(count);
        const surveyorsLabelText = this.ls.instant("nav.surveyors") || "Surveyors";
        const surveyorsLabel = this.escapeSvgText(surveyorsLabelText);
        const size = count > 999 ? 92 : count >= 100 ? 86 : 80;
        const center = size / 2;
        const countFontSize = count > 999 ? 16 : count >= 100 ? 18 : 21;
        const labelFontSize = surveyorsLabel.length > 9 ? 8 : 9;
        const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
                <defs>
                    <radialGradient id="surveyorClusterBody" cx="31%" cy="24%" r="78%">
                        <stop offset="0" stop-color="#ffffff" stop-opacity="0.34"/>
                        <stop offset="0.28" stop-color="#38bdf8" stop-opacity="0.88"/>
                        <stop offset="1" stop-color="#166534" stop-opacity="0.94"/>
                    </radialGradient>
                    <linearGradient id="surveyorClusterGlass" x1="0" y1="0" x2="0" y2="${size}">
                        <stop offset="0" stop-color="#ffffff" stop-opacity="0.46"/>
                        <stop offset="0.58" stop-color="#ffffff" stop-opacity="0"/>
                    </linearGradient>
                    <filter id="surveyorClusterGlow" x="-70%" y="-70%" width="240%" height="240%">
                        <feDropShadow dx="0" dy="0" stdDeviation="7" flood-color="#22c55e" flood-opacity="0.7"/>
                        <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#064e3b" flood-opacity="0.22"/>
                    </filter>
                    <clipPath id="surveyorClusterClip">
                        <circle cx="${center}" cy="${center}" r="${center - 10}"/>
                    </clipPath>
                </defs>
                <circle cx="${center}" cy="${center}" r="${center - 5}" fill="#22c55e" opacity="0.18"/>
                <circle cx="${center}" cy="${center}" r="${center - 10}" fill="url(#surveyorClusterBody)" filter="url(#surveyorClusterGlow)"/>
                <circle cx="${center}" cy="${center}" r="${center - 10}" fill="none" stroke="#dcfce7" stroke-opacity="0.82" stroke-width="1.5"/>
                <g clip-path="url(#surveyorClusterClip)">
                    <ellipse cx="${center - 10}" cy="${center - 17}" rx="${center - 14}" ry="16" fill="url(#surveyorClusterGlass)"/>
                    <path d="M 12 ${center + 8} C 25 ${center + 17} ${size - 25} ${center + 17} ${size - 12} ${center + 8} V ${size} H 12 Z" fill="#dcfce7" fill-opacity="0.17"/>
                </g>
                <circle cx="${center}" cy="${center}" r="${center - 18}" fill="#052e16" opacity="0.13"/>
                <path d="M ${center - 9} ${center - 17} H ${center + 9} M ${center - 6} ${center - 20} L ${center - 9} ${center - 17} L ${center - 6} ${center - 14} M ${center + 6} ${center - 20} L ${center + 9} ${center - 17} L ${center + 6} ${center - 14}" stroke="#dcfce7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <text x="${center}" y="${center + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${countFontSize}" font-weight="800" fill="#ffffff">${countText}</text>
                <text x="${center}" y="${center + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${labelFontSize}" font-weight="800" fill="#dcfce7">${surveyorsLabel}</text>
            </svg>
        `;

        return {
            url: this.svgDataUrl(svg),
            scaledSize: new google.maps.Size(size, size),
            anchor: new google.maps.Point(center, center),
        };
    }

    private zoomToSurveyorCluster(key: string): void {
        if (!this.map) return;

        const ids = this.surveyorClusterMembers.get(key) ?? [];
        const bounds = new google.maps.LatLngBounds();
        ids.forEach(id => {
            const marker = this.surveyorMarkers.get(id);
            if (marker) bounds.extend(marker.getPosition());
        });

        if (bounds.isEmpty()) return;

        const currentZoom = this.map.getZoom() ?? 13;
        const maxNextZoom = Math.min(currentZoom + 2, this.SURVEYOR_CLUSTER_MAX_ZOOM);
        google.maps.event.addListenerOnce(this.map, "idle", () => {
            const zoom = this.map?.getZoom();
            if (zoom !== undefined && zoom > maxNextZoom) {
                this.map?.setZoom(maxNextZoom);
            }
        });
        this.map.fitBounds(bounds, 96);
    }

    private async renderSurveyors(): Promise<void> {
        if (!this.map) return;

        const incoming = new Map(this._surveyors.map(s => [s.id, s]));
        let clusterChanged = false;
        let clusterPositionChanged = false;

        // 1. Remove missing surveyors
        for (const [id, marker] of this.surveyorMarkers.entries()) {
            if (!incoming.has(id)) {
                marker.setMap(null);
                this.surveyorMarkers.delete(id);
                this.removeRoute(id);
                clusterChanged = true;
            }
        }

        for (const s of this._surveyors) {
            const newPos = new google.maps.LatLng(s.latitude, s.longitude);

            let marker = this.surveyorMarkers.get(s.id);
            const iconUrl = this.getSurveyorIcon(s.vehicleType, s.status);
            const label = this.buildCaseLabel(s.assignedCaseCount ?? 0, s.status);

            if (!marker) {
                marker = new this.RotatingMarkerClass!(newPos, iconUrl);
                marker.setMap(this.map!);
                marker.addClickListener(() =>
                    this.ngZone.run(() =>
                        this.openPopup(
                            s.id,
                            marker!.getPosition(),
                            "surveyor",
                            s
                        )
                    )
                );
                marker.setLabel(label);
                this.surveyorMarkers.set(s.id, marker);
                clusterChanged = true;
            } else {
                const current = marker.getPosition();
                if (current.lat() !== s.latitude || current.lng() !== s.longitude) {
                    marker.setPosition(newPos);
                    clusterPositionChanged = true;
                }
                marker.setIconUrl(iconUrl);
                marker.setLabel(label);
            }

            // Update direction rotation from stored route path
            const prevPos = this.lastPositions.get(s.id);

            if (prevPos) {
                const distance = google.maps.geometry.spherical.computeDistanceBetween(prevPos, newPos);
                if (distance > 1) { // 1 meters threshold
                    const bearing = this.getBearingFromLatLng(prevPos, newPos);
                    marker.setRotation(bearing);
                }
            }
            this.lastPositions.set(s.id, newPos);

            if (this.activeMarkerId === s.id && this.activeTracker) {
                this.activeTracker.updateLatLng(newPos);
                this.selectedSurveyor = s;
            }
        }

        if (clusterChanged) {
            this.scheduleSurveyorClusterRender(true);
        } else if (clusterPositionChanged) {
            this.scheduleSurveyorClusterRender();
        }
    }
    private lastPositions = new Map<string, google.maps.LatLng>();
    private caseIconCache = new Map<string, google.maps.Icon>();
    private getBearingFromLatLng(
        prev: google.maps.LatLng,
        current: google.maps.LatLng
    ): number {
        const lat1 = prev.lat() * Math.PI / 180;
        const lon1 = prev.lng() * Math.PI / 180;
        const lat2 = current.lat() * Math.PI / 180;
        const lon2 = current.lng() * Math.PI / 180;

        const dLon = lon2 - lon1;

        const y = Math.sin(dLon) * Math.cos(lat2);
        const x =
            Math.cos(lat1) * Math.sin(lat2) -
            Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

        let brng = Math.atan2(y, x) * 180 / Math.PI;

        // normalize to 0–360
        return (brng + 360) % 360;
    }
    private getCaseIcon(caseType: number, status: number): google.maps.Icon {
        const key = `${caseType}-${status}`;
        if (!this.caseIconCache.has(key)) {
            this.caseIconCache.set(key, this.buildSvgIcon(getCaseIconPath(caseType, status)));
        }
        return this.caseIconCache.get(key)!;
    }

    private ensureCaseClusterer(): MarkerClusterer | undefined {
        if (!this.map) return undefined;

        if (!this.caseClusterer) {
            this.caseClusterer = new MarkerClusterer({
                map: this.map,
                algorithm: new SuperClusterAlgorithm({
                    maxZoom: 15,
                    radius: 70,
                }),
                renderer: this.caseClusterRenderer,
                onClusterClick: this.relaxedClusterClick,
            });
        }

        return this.caseClusterer;
    }

    private svgDataUrl(svg: string): string {
        return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
    }

    private escapeSvgText(text: string): string {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    private readonly caseClusterRenderer: Renderer = {
        render: ({ count, position }) => {
            const countText = count > 999 ? "999+" : String(count);
            const casesLabelText = this.ls.instant("nav.cases") || "Cases";
            const casesLabel = this.escapeSvgText(casesLabelText);
            const size = count > 999 ? 88 : count >= 100 ? 82 : 76;
            const center = size / 2;
            const countFontSize = count > 999 ? 16 : count >= 100 ? 18 : 21;
            const labelFontSize = casesLabel.length > 7 ? 9 : 10;
            const svg = `
                <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
                    <defs>
                        <radialGradient id="caseClusterBody" cx="30%" cy="22%" r="80%">
                            <stop offset="0" stop-color="#ffffff" stop-opacity="0.34"/>
                            <stop offset="0.26" stop-color="#86efac" stop-opacity="0.92"/>
                            <stop offset="1" stop-color="#15803d" stop-opacity="0.94"/>
                        </radialGradient>
                        <linearGradient id="caseClusterGlass" x1="0" y1="0" x2="0" y2="${size}">
                            <stop offset="0" stop-color="#ffffff" stop-opacity="0.48"/>
                            <stop offset="0.56" stop-color="#ffffff" stop-opacity="0"/>
                        </linearGradient>
                        <filter id="caseClusterGlow" x="-70%" y="-70%" width="240%" height="240%">
                            <feDropShadow dx="0" dy="0" stdDeviation="7" flood-color="#22c55e" flood-opacity="0.74"/>
                            <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#064e3b" flood-opacity="0.22"/>
                        </filter>
                        <clipPath id="caseClusterClip">
                            <circle cx="${center}" cy="${center}" r="${center - 10}"/>
                        </clipPath>
                    </defs>
                    <circle cx="${center}" cy="${center}" r="${center - 5}" fill="#22c55e" opacity="0.2"/>
                    <circle cx="${center}" cy="${center}" r="${center - 10}" fill="url(#caseClusterBody)" filter="url(#caseClusterGlow)"/>
                    <circle cx="${center}" cy="${center}" r="${center - 10}" fill="none" stroke="#bbf7d0" stroke-opacity="0.86" stroke-width="1.5"/>
                    <g clip-path="url(#caseClusterClip)">
                        <ellipse cx="${center - 9}" cy="${center - 16}" rx="${center - 14}" ry="15" fill="url(#caseClusterGlass)"/>
                        <path d="M 11 ${center + 7} C 24 ${center + 16} ${size - 24} ${center + 16} ${size - 11} ${center + 7} V ${size} H 11 Z" fill="#bbf7d0" fill-opacity="0.18"/>
                    </g>
                    <circle cx="${center}" cy="${center}" r="${center - 18}" fill="#052e16" opacity="0.12"/>
                    <circle cx="${center - 18}" cy="${center - 18}" r="3" fill="#dcfce7" fill-opacity="0.9"/>
                    <text x="${center}" y="${center + 3}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${countFontSize}" font-weight="800" fill="#ffffff">${countText}</text>
                    <text x="${center}" y="${center + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${labelFontSize}" font-weight="800" fill="#dcfce7">${casesLabel}</text>
                </svg>
            `;

            return new google.maps.Marker({
                position,
                icon: {
                    url: this.svgDataUrl(svg),
                    scaledSize: new google.maps.Size(size, size),
                    anchor: new google.maps.Point(center, center),
                },
                title: `${count} ${casesLabelText}`,
                zIndex: Number(google.maps.Marker.MAX_ZINDEX) + count,
            });
        },
    };
    private iconCache = new Map<string, google.maps.Icon>();

    getCachedIcon(vehicleType: number, status: number): google.maps.Icon {
        const key = `${vehicleType}-${status}`;
        if (!this.iconCache.has(key)) {
            this.iconCache.set(key, {
                url: this.getSurveyorIcon(vehicleType, status),
                scaledSize: new google.maps.Size(32, 32),
                labelOrigin: new google.maps.Point(30, 3),
            });
        }
        return this.iconCache.get(key)!;
    }

    private buildCaseLabel(count: number, status: number): google.maps.MarkerLabel | null {
        if (status !== SurveyorStatusEnum.Active) return null;
        if ((count ?? 0) === 0) return null;
        const colorClass = count <= 2 ? 'surveyor-case-badge-green' : 'surveyor-case-badge-red';
        return {
            text: String(count),
            color: '#ffffff',
            fontSize: '9px',
            fontWeight: 'bold',
            className: `surveyor-case-badge ${colorClass}`,
        };
    }

    private renderCases(): void {
        if (!this.map) return;

        const clusterer = this.ensureCaseClusterer();
        const incoming = new Map(this._cases.map(c => [c.id, c]));

        // 1. Remove missing cases
        for (const [id, marker] of this.caseMarkers.entries()) {
            if (!incoming.has(id)) {
                clusterer?.removeMarker(marker, true);
                marker.setMap(null);
                this.caseMarkers.delete(id);
            }
        }

        // 2. Create or update markers
        for (const c of this._cases) {
            const newPos = new google.maps.LatLng(c.latitude, c.longitude);

            let marker = this.caseMarkers.get(c.id);

            if (!marker) {
                marker = new google.maps.Marker({
                    title: c.caseNumber,
                    position: newPos,
                    icon: this.getCaseIcon(c.caseType, c.status),
                    optimized: true,
                });
                marker.addListener("click", () =>
                    this.openPopup(
                        c.id,
                        marker!.getPosition()!, // ✅ always fresh position
                        "case",
                        c
                    )
                );

                this.caseMarkers.set(c.id, marker);
                clusterer?.addMarker(marker, true);

            } else {
                // ✅ UPDATE only (no new listeners)
                marker.setPosition(newPos);
                marker.setIcon(this.getCaseIcon(c.caseType, c.status));
            }

            // ✅ Live tracking for open popup
            if (this.activeMarkerId === c.id && this.activeTracker) {
                this.activeTracker.updateLatLng(newPos);
                this.selectedCase = c;
                this.caseFields = this.buildCaseFields(c);
            }
        }

        clusterer?.render();
    }

    getSurveyorStatus(status: number): string {
        return (
            SURVEYOR_STATUS_MAP[status as keyof typeof SURVEYOR_STATUS_MAP] ??
            "Unknown"
        );
    }

    async assignToCase(selectedCase: CaseItem, assign: number) {
        const wasAlreadyAssigned = selectedCase.status === CaseStatusEnum.Assigned;
        const previousSurveyorId = selectedCase.assignedSurveyorId;

        const title = `${this.ls.instant(assign === this.AssignStatus.Assign ? 'map.assignTitle' : 'map.reassignTitle')} ${selectedCase.caseNumber}`;
        const modalRef = this.modal.open({
            title: title,
            component: AvailableSurveyorsComponent,
            size: 'lg',
            data: {
                selectedCase: selectedCase,
                assigned: assign
            }
        });

        const result = await modalRef.result;

        if (result && this.selectedCase) {
            const caseId = this.selectedCase.id;

            this.selectedCase.status = 2;
            this.selectedCase.assignedSurveyorId = result.surveyorId;
            this.selectedCase.assignedSurveyorName = result.surveyorName;
            this.caseFields = this.buildCaseFields(this.selectedCase);

            const c = this._cases.find(x => x.id === caseId);
            if (c) {
                c.status = 2;
                c.assignedSurveyorId = result.surveyorId;
                c.assignedSurveyorName = result.surveyorName;
            }

            // Update cases$ so the dashboard cases table shows the new surveyor name
            const updatedCases = this.state.cases$.value.map(sc =>
                sc.id === caseId
                    ? { ...sc, status: 2, assignedSurveyorId: result.surveyorId, assignedSurveyorName: result.surveyorName }
                    : sc
            );
            this.state.cases$.next(updatedCases);

            // // Update surveyors$ to adjust assignedCaseCount for new and previous surveyor
            // const updatedSurveyors = this.state.surveyors$.value.map(sv => {
            //     if (sv.id === result.surveyorId) {
            //         return { ...sv, assignedCaseCount: (sv.assignedCaseCount ?? 0) };
            //     }
            //     if (wasAlreadyAssigned && previousSurveyorId && sv.id === previousSurveyorId) {
            //         return { ...sv, assignedCaseCount: Math.max(0, (sv.assignedCaseCount ?? 1)) };
            //     }
            //     return sv;
            // });
            // this.state.surveyors$.next(updatedSurveyors);

            this.renderCases();
            this.animateCaseUpdate(caseId);
        }
    }

    private animateCaseUpdate(caseId: string) {
        const marker = this.caseMarkers.get(caseId);
        if (!marker) return;

        marker.setAnimation(google.maps.Animation.BOUNCE);

        setTimeout(() => {
            marker.setAnimation(null);
        }, 1200);

        const updatedCase = this._cases.find(c => c.id === caseId);
        if (!updatedCase) return;
        marker.setIcon(this.buildSvgIcon(getCaseIconPath(updatedCase.caseType, updatedCase.status)));
        if (this.map && marker.getPosition()) {
            this.map.panTo(marker.getPosition()!);
            this.map.setZoom(15);
        }
    }

    private refreshPopupPosition() {
        if (this.activeTracker && this.activeMarkerId) {
            const pos =
                this.caseMarkers.get(this.activeMarkerId)?.getPosition() ??
                this.surveyorMarkers.get(this.activeMarkerId)?.getPosition();
            if (pos) this.activeTracker.updateLatLng(pos);
        }
    }

    getSurveyorIcon(vehicleType: number, status: number): string {

        const vehicle = vehicleType === 1 ? 'car' : 'motor';

        let statusKey = 'inactive';

        switch (status) {
            case 1:
                statusKey = 'active';
                break;
            case 2:
                statusKey = 'inactive';
                break;
            case 3:
                statusKey = 'break';
                break;
        }

        const key = `${vehicle}_${statusKey}` as SurveyorIconKey;
        let data = SURVEYOR_ICON_PATH[key];
        return data;
    }

    trackByCaseNumber(index: number, item: any): string {
        return item.caseNumber;
    }
}

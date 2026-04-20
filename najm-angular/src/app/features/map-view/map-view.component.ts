import { AfterViewInit, Component, ElementRef, EventEmitter, Input, NgZone, OnDestroy, Output, TemplateRef, ViewChild, inject, } from "@angular/core";
import { CommonModule } from "@angular/common";
import { CaseItem, CaseStatusEnum, CaseTypeEnum, LatLongCoordinate, Surveyor, SurveyorStatusEnum, } from "../../models/domain.models";
import { GoogleMapsService } from "../../core/google-maps.service";
import { SURVEYOR_STATUS_MAP, } from "../../shared/constants/surveyor-status.map";
import { CASE_STATUS_TO_ICON, getCaseStatusClass, AssignStatus, POLICE_CAR_SVG, INCIDENT_CASE_SVG, } from "../../shared/constants/case-status.map";
import { SharedTableComponent, TableColumn, } from "../../ui-system/shared-table.component";
import { ModelService } from "../../ui-system/model/model.service";
import { AvailableSurveyorsComponent } from "../surveyors/available-surveyors/available-surveyors.component";
import { ApiService } from "../../core/api.service";
import { firstValueFrom } from "rxjs";
import { UIHelper } from "../../shared/ui-helpers/uiHelpers";

type CoordTracker = google.maps.OverlayView & {
    dismiss(): void;
    updateLatLng(pos: google.maps.LatLng): void;
};
type CoordTrackerCtor = new (
    pos: google.maps.LatLng,
    zone: NgZone,
    cb: (x: number, y: number) => void,
) => CoordTracker;

@Component({
    selector: "app-map-view",
    standalone: true,
    imports: [CommonModule, SharedTableComponent],
    templateUrl: "./map-view.component.html",
    styleUrl: "./map-view.component.css"
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
    private readonly apiService = inject(ApiService);
    @ViewChild("mapHost", { static: true })
    private readonly mapHost!: ElementRef<HTMLDivElement>;
    @ViewChild("mapWrapper", { static: true })
    private readonly mapWrapper!: ElementRef<HTMLDivElement>;
    @ViewChild("popupHost", { static: true })
    private readonly popupHost!: ElementRef<HTMLDivElement>;
    @ViewChild("caseStatusTpl", { static: true }) statusTpl!: TemplateRef<any>;

    private _surveyors: Surveyor[] = [];
    private _cases: CaseItem[] = [];
    private _latLongCoordinate: LatLongCoordinate = { lat: 31.953808, long: 35.831322 };
    
    @Input() set latLongCoordinate(value: LatLongCoordinate) {
    this._latLongCoordinate = value;
    if (this.map) {
        const newCenter = {
            lat: value.lat,
            lng: value.long,
        };
        this.map.panTo(newCenter);   // smooth move
        this.map.setZoom(13);        // optional (adjust as needed)
    }

    this.renderSurveyors();
}

    @Input() set surveyors(value: Surveyor[]) {
        this._surveyors = value;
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
    private buildSvgIcon(svg: string): google.maps.Icon {
        return {
            url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
            scaledSize: new google.maps.Size(34, 34), // keep light & sharp
            anchor: new google.maps.Point(17, 17),
        };
    }
    private map?: google.maps.Map;
    private directionsRenderer!: google.maps.DirectionsRenderer;
    private directionsService!: google.maps.DirectionsService;
    private readonly surveyorMarkers = new Map<string, google.maps.Marker>();
    private readonly caseMarkers = new Map<string, google.maps.Marker>();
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
            setTimeout(() => this.refreshPopupPosition(), 150);
        });
    };
    public caseStatusEnum = CaseStatusEnum;
    public surveyorStatusEnum = SurveyorStatusEnum;

    SURVEYOR_STATUS_MAP = SURVEYOR_STATUS_MAP;
    getCaseStatusFn = getCaseStatusClass;
    getCaseStatusLabel = CASE_STATUS_TO_ICON;
    AssignStatus = AssignStatus;

    // ── Popup state ───────────────────────────────────────────────────────────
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

    // ── Test helpers ──────────────────────────────────────────────────────────
    testStep = 0;
    readonly testPositions = [
        { lat: 24.7136, lng: 46.6753 },
        { lat: 24.725, lng: 46.69 },
        { lat: 24.705, lng: 46.66 },
        { lat: 24.719, lng: 46.682 },
    ];

    testCaseStep = 0;
    readonly testCasePositions = [
        { lat: 24.71, lng: 46.67 },
        { lat: 24.723, lng: 46.695 },
        { lat: 24.706, lng: 46.664 },
        { lat: 24.717, lng: 46.686 },
    ];
    ngOnDestroy(): void {
        this.closePopup();
        this.mapClickListener?.remove();
        window.removeEventListener('resize', this.onResize);
        document.removeEventListener('fullscreenchange', this.fullscreenChangeHandler);
        document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
    }
    testMoveMarker(): void {
        this.testStep = (this.testStep + 1) % this.testPositions.length;
        const { lat, lng } = this.testPositions[this.testStep];
        const s = this._surveyors.find((x) => x.surveyorId === "S1");
        if (!s) return;
        s.latitude = lat;
        s.longitude = lng;
        this.renderSurveyors();
    }
    testMoveCase(): void {
        this.testCaseStep = (this.testCaseStep + 1) % this.testCasePositions.length;
        const { lat, lng } = this.testCasePositions[this.testCaseStep];
        const c = this._cases.find((x) => x.id === "C1");
        if (!c) return;
        c.latitude = lat;
        c.longitude = lng;
        this.renderCases();
    }
    async ngAfterViewInit(): Promise<void> {
        await this.mapsService.load();

        this.TrackerClass = this.buildTrackerClass();

        this.map = new google.maps.Map(this.mapHost.nativeElement, {
            center: { lat: this._latLongCoordinate.lat, lng: this._latLongCoordinate.long },
            zoom: 13,
            mapId: "najm-geolocator",
        });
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
            this.ngZone.run(() => this.closePopup()),
        );
        window.addEventListener('resize', this.onResize);
        document.addEventListener('fullscreenchange', this.fullscreenChangeHandler);
        document.addEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);

        this.renderSurveyors();
        this.renderCases();

        this.surveyorTableColumns = [
            { key: "caseNumber", label: "Case #" },
            {
                key: "status",
                label: "Status",
                type: "custom",
                template: this.statusTpl,
            },
            { key: "caseType", label: "Case Type" },
            { key: "createdAt", label: "Created At" },
            { key: "city", label: "City" },
            { key: "zone", label: "Zone" },
            { key: "etaMinutes", label: "Est Time" },
        ];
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

                let polyline = this.routePolylines.get(id);

                if (!polyline) {
                    polyline = new google.maps.Polyline({
                        path,
                        strokeColor: this.ROUTE_COLOR,
                        strokeOpacity: 0.75,   // slightly stronger visibility
                        strokeWeight: 5,
                        geodesic: true,
                        map: this.map!,
                    });

                    this.routePolylines.set(id, polyline);
                } else {
                    polyline.setPath(path);
                }
            }
        );
    }
    private onResize = () => {
        if (!this.map) return;

        google.maps.event.trigger(this.map, 'resize');

        setTimeout(() => {
            this.refreshPopupPosition();
        }, 100);
    };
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
                const pt = this.getProjection().fromLatLngToContainerPixel(this.latLng);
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
        return this._cases.find(c => c.assignedSurveyorId === surveyorId);
    }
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
            this.caseFields = this.buildCaseFields(data as CaseItem);
        } else {
            this.selectedSurveyor = data as Surveyor;
            this.surveyorTableData = await this.buildSurveyorRows(data as any);
        }
        this.popupVisible = true;

        this.activeTracker = new this.TrackerClass(latLng, this.ngZone, (x, y) => {
            this.popupX = x;
            this.popupY = y;
        });
        this.activeTracker.setMap(this.map);
    }
    caseColor(status: number): string {
        const m: Record<number, string> = {
            1: "#3b82f6",
            2: "#f59e0b",
            3: "#16a34a",
            4: "#6b7280",
            5: "#ef4444",
            6: "#a855f7",
        };
        return m[status] ?? "#6b7280";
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

    private buildCaseFields(
        c: CaseItem,
    ): Array<{ label: string; value: string | number }> {
        const statusLabels: Record<number, string> = {
            1: "Registered",
            2: "Assigned",
            3: "Arrived",
            4: "Closed",
            5: "Rejected",
            6: "Duplicate",
        };
        const rows: Array<{ label: string; value: string | number }> = [
            { label: "Status", value: statusLabels[c.status] ?? "Unknown" },
            {
                label: "Type",
                value: c.caseType === CaseTypeEnum.RMS ? "RMS" : "Normal",
            },
            { label: "Surveyor", value: c.assignedSurveyorId ?? "—" },
            { label: "Created at", value: this.fmtTime(c.createdTimeUtc) },
        ];
        if (c.assignmentTimeUtc)
            rows.push({
                label: "Assigned at",
                value: this.fmtTime(c.assignmentTimeUtc),
            });
        if (c.arrivalTimeUtc)
            rows.push({ label: "Arrived at", value: this.fmtTime(c.arrivalTimeUtc) });
        if (c.status === CaseStatusEnum.Assigned)
            rows.push({ label: "ES.Time", value: c.etaMinutes ? c.etaMinutes : 0 });
        return rows;
    }
    private async buildSurveyorRows(s: Surveyor): Promise<any[]> {
        try {
            const res = await firstValueFrom(
                this.apiService.GetCasesBySurveyorId(s.surveyorId)
            );
            // map API response to your UI format if needed
            var data = res.map((item: any) => ({
                caseNumber: item.caseMap.caseNumber,
                status: item.caseMap.status,
                caseType: UIHelper.getCaseTypeText(item.caseMap.caseType),
                createdDate: item.caseMap.createdDate,
                city: item.caseMap.cityNameEn,
                zone: item.caseMap.zoneNameEn,
                etaMinutes: item.etaMinutes,
                createdAt: item.caseMap.registrationTimeUtc,
            }));
            return data;

        } catch (error) {
            console.error('Error fetching surveyor cases', error);
            return [];
        }
    }
    //     private async buildSurveyorRows(s: Surveyor): Promise<Array<any>> {
    //         // To do call api to get the case details by id to show it in the  popup
    //         const statusLabels: Record<number, string> = {
    //             1: "Active",
    //             2: "Inactive",
    //             3: "On Break",
    //         };
    // return Promise.resolve(()=>{
    //  this.apiService.GetCasesBySurveyorId(s.surveyorId).subscribe(res => {
    //             return res;
    //         });
    // })


    //         return [
    //             {
    //                 caseNumber: "C-1001",
    //                 status: 1,
    //                 caseType: "Accident",
    //                 createdDate: "2026-04-18",
    //                 lat: "30.0444",
    //                 long: "31.2357",
    //                 etaMinutes: "15",
    //                 createdAt: "2026-04-18 10:30",
    //             },
    //             {
    //                 caseNumber: "C-1002",
    //                 status: 3,
    //                 caseType: "Breakdown",
    //                 createdDate: "2026-04-17",
    //                 lat: "29.9792",
    //                 long: "31.1342",
    //                 etaMinutes: "0",
    //                 createdAt: "2026-04-17 08:15",
    //             },
    //             {
    //                 caseNumber: "C-1002",
    //                 status: 3,
    //                 caseType: "Breakdown",
    //                 createdDate: "2026-04-17",
    //                 lat: "29.9792",
    //                 long: "31.1342",
    //                 etaMinutes: "0",
    //                 createdAt: "2026-04-17 08:15",
    //             },
    //             {
    //                 caseNumber: "C-1002",
    //                 status: 3,
    //                 caseType: "Breakdown",
    //                 createdDate: "2026-04-17",
    //                 lat: "29.9792",
    //                 long: "31.1342",
    //                 etaMinutes: "0",
    //                 createdAt: "2026-04-17 08:15",
    //             },
    //             {
    //                 caseNumber: "C-1002",
    //                 status: 3,
    //                 caseType: "Breakdown",
    //                 createdDate: "2026-04-17",
    //                 lat: "29.9792",
    //                 long: "31.1342",
    //                 etaMinutes: "0",
    //                 createdAt: "2026-04-17 08:15",
    //             },
    //             {
    //                 caseNumber: "C-1002",
    //                 status: 3,
    //                 caseType: "Breakdown",
    //                 createdDate: "2026-04-17",
    //                 lat: "29.9792",
    //                 long: "31.1342",
    //                 etaMinutes: "0",
    //                 createdAt: "2026-04-17 08:15",
    //             },
    //             {
    //                 caseNumber: "C-1002",
    //                 status: 3,
    //                 caseType: "Breakdown",
    //                 createdDate: "2026-04-17",
    //                 lat: "29.9792",
    //                 long: "31.1342",
    //                 etaMinutes: "0",
    //                 createdAt: "2026-04-17 08:15",
    //             },
    //         ];
    //     }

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

    private async renderSurveyors(): Promise<void> {
        if (!this.map) return;

        for (const s of this._surveyors) {
            const newPos = new google.maps.LatLng(s.latitude, s.longitude);

            const marker =
                this.surveyorMarkers.get(s.surveyorId) ??
                new google.maps.Marker({
                    map: this.map,
                    title: s.name,
                });

            marker.setPosition(newPos);

            // 🚨 AUTO DRAW ROUTE WHEN MOVING
            const assignedCase = this.getCaseBySurveyor(s.surveyorId);
            if (assignedCase) {
                this.drawRoute(
                    s.surveyorId,
                    { lat: s.latitude, lng: s.longitude },
                    { lat: assignedCase.latitude, lng: assignedCase.longitude }
                );
            }

            // 🚓 POLICE CAR SVG ICON (clean + light)
            marker.setIcon(this.buildSvgIcon(POLICE_CAR_SVG));

            google.maps.event.clearListeners(marker, "click");
            marker.addListener("click", () =>
                this.ngZone.run(() =>
                    this.openPopup(s.surveyorId, marker.getPosition()!, "surveyor", s),
                ),
            );

            this.surveyorMarkers.set(s.surveyorId, marker);

            // 📍 live popup follow update
            if (this.activeMarkerId === s.surveyorId && this.activeTracker) {
                this.activeTracker.updateLatLng(newPos);
                this.selectedSurveyor = s;
                this.surveyorTableData = await this.buildSurveyorRows(s);
            }
        }
    }

    private renderCases(): void {
        if (!this.map) return;

        for (const c of this._cases) {
            const newPos = new google.maps.LatLng(c.latitude, c.longitude);

            const marker =
                this.caseMarkers.get(c.id) ??
                new google.maps.Marker({
                    map: this.map,
                    title: c.caseNumber,
                });

            marker.setPosition(newPos);

            // 🚨 INCIDENT SVG ICON
            marker.setIcon(this.buildSvgIcon(INCIDENT_CASE_SVG));

            google.maps.event.clearListeners(marker, "click");
            marker.addListener("click", () =>
                this.ngZone.run(() =>
                    this.openPopup(c.id, marker.getPosition()!, "case", c),
                ),
            );

            this.caseMarkers.set(c.id, marker);

            // 📍 live popup follow update
            if (this.activeMarkerId === c.id && this.activeTracker) {
                this.activeTracker.updateLatLng(newPos);
                this.selectedCase = c;
                this.caseFields = this.buildCaseFields(c);
            }
        }
    }

    getSurveyorStatus(status: number): string {
        return (
            SURVEYOR_STATUS_MAP[status as keyof typeof SURVEYOR_STATUS_MAP] ??
            "Unknown"
        );
    }
    async assignToCase(selectedCase: CaseItem, assign: number) {

        const title = assign === this.AssignStatus.Assign ? `Assign ${selectedCase.caseNumber}` : `Re-assign ${selectedCase.caseNumber}`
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

            const c = this._cases.find(x => x.id === caseId);
            if (c) {
                c.status = 2;
                c.assignedSurveyorId = result.surveyorId;
            }

            this.renderCases()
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
        marker.setIcon(this.buildSvgIcon(INCIDENT_CASE_SVG));
        if (this.map && marker.getPosition()) {
            this.map.panTo(marker.getPosition()!);
            this.map.setZoom(15);
        }
    }

    private refreshPopupPosition() {
        if (this.activeTracker && this.activeMarkerId) {
            const marker = this.caseMarkers.get(this.activeMarkerId)
                || this.surveyorMarkers.get(this.activeMarkerId);

            if (marker?.getPosition()) {
                this.activeTracker.updateLatLng(marker.getPosition()!);
            }
        }
    }

}

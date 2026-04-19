import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnDestroy,
  Output,
  TemplateRef,
  ViewChild,
  inject,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  CaseItem,
  CaseStatusEnum,
  CaseTypeEnum,
  Surveyor,
  SurveyorStatusEnum,
  SurveyorTypeEnum,
} from "../../models/domain.models";
import { GoogleMapsService } from "../../core/google-maps.service";
import {
  SURVEYOR_ICON_SVG,
  SURVEYOR_STATUS_MAP,
  SURVEYOR_STATUS_TO_ICON,
} from "../../shared/constants/surveyor-status.map";
import {
  CASE_STATUS_TO_ICON,
  CASE_ICON_SVG,
  getCaseStatusClass,
  AssignStatus,
} from "../../shared/constants/case-status.map";
import {
  SharedTableComponent,
  TableColumn,
} from "../../ui-system/shared-table.component";
import { ModelService } from "../../ui-system/model/model.service";
import { AvailableSurveyorsComponent } from "../surveyors/available-surveyors/available-surveyors.component";

export const POLICE_CAR_SVG = `
<svg width="32" height="32" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g>
    <rect x="10" y="28" width="44" height="16" rx="4" fill="#1a73e8"/>
    <rect x="18" y="20" width="28" height="10" rx="3" fill="#4285F4"/>
    <circle cx="20" cy="48" r="5" fill="#111827"/>
    <circle cx="44" cy="48" r="5" fill="#111827"/>
    <rect x="14" y="32" width="36" height="4" fill="#ffffff" opacity="0.6"/>
    <circle cx="32" cy="18" r="2" fill="#ef4444"/>
    <circle cx="36" cy="18" r="2" fill="#22c55e"/>
  </g>
</svg>
`;

export const INCIDENT_CASE_SVG = `
<svg width="34" height="34" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <g>
    <!-- outer alert circle -->
    <circle cx="32" cy="32" r="22" fill="#ef4444" opacity="0.15"/>

    <!-- main pin -->
    <circle cx="32" cy="28" r="14" fill="#ef4444"/>

    <!-- inner warning icon -->
    <path d="M32 20 L38 34 H26 Z" fill="white"/>
    <rect x="30.5" y="26" width="3" height="6" fill="white"/>

    <!-- bottom pointer -->
    <path d="M32 58 L24 40 H40 Z" fill="#ef4444"/>
  </g>
</svg>
`;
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
  template: `
    <section class="card map-shell">
      <div class="map-toolbar">
        <div>
          <div class="title">Live Geo Map</div>
          <div class="muted">
            Cases, surveyors, routes and live operational signals
          </div>
        </div>
        <div class="badge success">Push updates enabled</div>
      </div>

      <!-- ── Test bar (remove in production) ─────────────────────────── -->
      <div class="test-bar">
        <span class="test-label">Real-time test:</span>
        <button class="test-btn" (click)="testMoveMarker()">
          Move Surveyor S1 → step {{ testStep + 1 }} /
          {{ testPositions.length }}
        </button>
        <button class="test-btn" (click)="testMoveCase()">
          Move Case C1 → step {{ testCaseStep + 1 }} /
          {{ testCasePositions.length }}
        </button>
        <span class="test-hint"
          >Open a popup first, then click a move button to see it follow.</span
        >
      </div>

      <div class="map-wrapper" #mapWrapper>
        <div #mapHost class="map-host"></div>

        <!-- popup-host is moved into mapHost on fullscreen so it stays on top -->
        <div #popupHost class="popup-host">
        <!-- ── Floating popup ────────────────────────────────────────── -->
        <div
          *ngIf="popupVisible"
          class="map-popup"
          [style.left.px]="popupX"
          [style.top.px]="popupY"
        >
          <!-- Case popup -->
          <ng-container *ngIf="popupType === 'case' && selectedCase">
            <div class="popup-card">
              <div
                class="popup-header"
                [ngStyle]="{ background: caseColor(selectedCase.status) }"
              >
                <span class="popup-badge">Case</span>
                <span class="popup-title">{{ selectedCase.caseNumber }}</span>
              </div>
              <div class="popup-body">
                <div *ngFor="let f of caseFields" class="popup-row">
                  <span class="popup-label">{{ f.label }}</span>
                  <span class="popup-value">{{ f.value }}</span>
                </div>
                @if (selectedCase.status === caseStatusEnum.Registered) {
                  <button class="popup-btn" (click)="assignToCase(selectedCase , AssignStatus.Assign)">Assign</button>
                }
                @if (selectedCase.status === caseStatusEnum.Assigned) {
                  <button class="popup-btn" (click)="assignToCase(selectedCase , AssignStatus.ReAssign)">Reassign</button>
                }
              </div>
            </div>
          </ng-container>

          <!-- Surveyor popup -->
          <ng-container *ngIf="popupType === 'surveyor' && selectedSurveyor">
            <div class="popup-card">
              <div
                class="popup-header"
                [ngStyle]="{
                  background: surveyorColor(selectedSurveyor.status),
                }"
              >
                <span class="popup-badge">Surveyor</span>
                <span class="popup-title">{{ selectedSurveyor.name }}</span>
              </div>
              <div class="popup-body--table">
                <div
                  class="bg-white rounded-xl shadow-sm border p-3 flex items-center justify-between mb-2"
                >
                  <!-- Left -->
                  <div class="flex items-center gap-3">
                    <!-- Status Badge -->
                    <span
                      class="px-3 py-1 text-xs rounded-full font-medium"
                      [ngClass]="{
                        'bg-green-100 text-green-700':
                          selectedSurveyor.status === surveyorStatusEnum.Active,
                        'bg-yellow-100 text-yellow-700':
                          selectedSurveyor.status ===
                          surveyorStatusEnum.Inactive,
                        'bg-gray-100 text-gray-600':
                          selectedSurveyor.status ===
                          surveyorStatusEnum.OnBreak,
                      }"
                    >
                      {{ getSurveyorStatus(selectedSurveyor.status) }}
                    </span>

                    <!-- Type -->
                    <span class="text-sm text-gray-600">
                      {{
                        selectedSurveyor.VehicleType === 1
                          ? "Motorcycle"
                          : "Car"
                      }}
                    </span>
                  </div>

                  <!-- Right -->
                  <div class="text-sm font-semibold text-gray-800">
                    {{ selectedSurveyor.assignedCaseCount }} Cases
                  </div>
                </div>

                <app-shared-table
                  [data]="surveyorTableData"
                  [columns]="surveyorTableColumns"
                />
              </div>
            </div>
          </ng-container>

          <div class="popup-arrow"></div>
        </div>
        </div> <!-- /popup-host -->
      </div>
    </section>

    <ng-template #caseStatusTpl let-row>
      <span
        class="px-2 py-1 text-xs rounded-full font-medium"
        [ngClass]="getCaseStatusFn(row.status)"
      >
        {{ getCaseStatusLabel[row.status] }}
      </span>
    </ng-template>
  `,
  styles: [
    `
      .map-shell {
        padding: 16px;
      }
      .map-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
      }
      .title {
        font-size: 18px;
        font-weight: 800;
      }

      /* ── Test bar ────────────────────────────────────────────────────── */
      .test-bar {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        background: #fefce8;
        border: 1px dashed #fbbf24;
        border-radius: 10px;
        padding: 8px 14px;
        margin-bottom: 12px;
      }
      .test-label {
        font-size: 12px;
        font-weight: 700;
        color: #92400e;
      }
      .test-btn {
        padding: 5px 12px;
        border: 1px solid #f59e0b;
        border-radius: 6px;
        background: #fff;
        font-size: 12px;
        font-weight: 600;
        color: #b45309;
        cursor: pointer;
        transition: background 0.15s;
      }
      .test-btn:hover {
        background: #fef3c7;
      }
      .test-hint {
        font-size: 11px;
        color: #a16207;
        margin-left: auto;
      }

      /* ── Map frame ───────────────────────────────────────────────────── */
      .map-wrapper {
        position: relative;
      }
      .map-host {
        height: 540px;
        border-radius: 18px;
        overflow: hidden;
        border: 1px solid var(--line);
        background: #eaf1ff;
      }
      /* Allow popup to overflow map bounds when in fullscreen */
      .map-host.fs-active {
        overflow: visible;
      }
      .popup-host {
        position: absolute;
        top: 0;
        left: 0;
        pointer-events: none;
      }

      /* ── Floating popup ──────────────────────────────────────────────── */
      .map-popup {
        position: absolute;
        z-index: 1000;
        transform: translate(-50%, calc(-100% - 12px));
        filter: drop-shadow(0 6px 28px rgba(0, 0, 0, 0.22))
          drop-shadow(0 1px 4px rgba(0, 0, 0, 0.1));
        min-width: 240px;
        max-width: none;
        width: max-content;
        pointer-events: auto;
      }
      .popup-card {
        background: white;
        border-radius: 12px;
        overflow: hidden;
        font-family:
          -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .popup-header {
        padding: 10px 14px;
      }
      .popup-badge {
        display: block;
        font-size: 10px;
        color: rgba(255, 255, 255, 0.72);
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.07em;
        margin-bottom: 3px;
      }
      .popup-title {
        display: block;
        font-size: 14px;
        color: #fff;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .popup-body {
        padding: 8px 14px 12px;
      }
      .popup-body--table {
        padding: 8px;
      }
      .popup-row {
        display: flex;
        align-items: baseline;
        padding: 4px 0;
        border-bottom: 1px solid #f3f4f6;
      }
      .popup-row:last-of-type {
        border-bottom: none;
      }
      .popup-label {
        font-size: 11px;
        color: #9ca3af;
        min-width: 72px;
        flex-shrink: 0;
      }
      .popup-value {
        font-size: 12px;
        color: #111827;
        font-weight: 500;
      }
      .popup-btn {
        display: block;
        width: 100%;
        margin-top: 10px;
        padding: 7px 0;
        background: #2563eb;
        color: #fff;
        border: none;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s;
      }
      .popup-btn:hover {
        background: #1d4ed8;
      }
      .popup-arrow {
        width: 16px;
        height: 10px;
        background: white;
        clip-path: polygon(0 0, 100% 0, 50% 100%);
        margin: -1px auto 0;
      }
    `,
  ],
})
export class MapViewComponent implements AfterViewInit, OnDestroy {
  @ViewChild("mapHost", { static: true })
  private readonly mapHost!: ElementRef<HTMLDivElement>;
  @ViewChild("mapWrapper", { static: true })
  private readonly mapWrapper!: ElementRef<HTMLDivElement>;
  @ViewChild("popupHost", { static: true })
  private readonly popupHost!: ElementRef<HTMLDivElement>;
  @ViewChild("caseStatusTpl", { static: true }) statusTpl!: TemplateRef<any>;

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
  private routeColors: string[] = [
    "#60A5FA", // soft blue
    "#34D399", // soft green
    "#FBBF24", // soft yellow
    "#F472B6", // soft pink
    "#A78BFA", // soft purple
    "#FB7185", // soft red
    "#38BDF8", // sky blue
  ];

  private map?: google.maps.Map;
  private routeData = new Map<string, { from: string; to: string }>();
  private directionsRenderer!: google.maps.DirectionsRenderer;
  private directionsService!: google.maps.DirectionsService;
  private routeRenderers = new Map<string, google.maps.DirectionsRenderer>();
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

  // ── Mock data ─────────────────────────────────────────────────────────────
  private _surveyors: Surveyor[] = [];

  private _cases: CaseItem[] = [];

  // ── Lifecycle ─────────────────────────────────────────────────────────────



  async ngAfterViewInit(): Promise<void> {
    await this.mapsService.load();

    this.TrackerClass = this.buildTrackerClass();

    // ✅ Create map FIRST
    this.map = new google.maps.Map(this.mapHost.nativeElement, {
      center: { lat: 31.953808, lng: 35.831322 },
      zoom: 13,
      mapId: "najm-geolocator",
    });

    // ✅ THEN create services
    this.directionsService = new google.maps.DirectionsService();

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
      { key: "caseType", label: "Type" },
      { key: "createdDate", label: "Created At" },
      { key: "lat", label: "latitude" },
      { key: "long", label: "longitude" },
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

private drawRoute(
  id: string,
  origin: google.maps.LatLngLiteral,
  destination: google.maps.LatLngLiteral
) {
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

  ngOnDestroy(): void {
    this.closePopup();
    this.mapClickListener?.remove();
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('fullscreenchange', this.fullscreenChangeHandler);
    document.removeEventListener('webkitfullscreenchange', this.fullscreenChangeHandler);
  }

  // ── Test actions ──────────────────────────────────────────────────────────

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

  // ── CoordTracker factory ──────────────────────────────────────────────────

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

  // ── Popup management ──────────────────────────────────────────────────────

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
  private openPopup(
    id: string,
    latLng: google.maps.LatLng,
    type: "case" | "surveyor",
    data: CaseItem | Surveyor,
  ): void {
    if (!this.map || !this.TrackerClass) return;
    this.closePopup();

    this.activeMarkerId = id;
    this.popupType = type;
    if (type === "case") {
      this.selectedCase = data as CaseItem;
      this.caseFields = this.buildCaseFields(data as CaseItem);
    } else {
      this.selectedSurveyor = data as Surveyor;
      this.surveyorTableData = this.buildSurveyorRows(data as Surveyor);
    }
    this.popupVisible = true;

    this.activeTracker = new this.TrackerClass(latLng, this.ngZone, (x, y) => {
      this.popupX = x;
      this.popupY = y;
    });
    this.activeTracker.setMap(this.map);
  }

  // ── Template helpers ──────────────────────────────────────────────────────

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

  // ── Data builders ─────────────────────────────────────────────────────────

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

  private buildSurveyorRows(s: Surveyor): Array<any> {
    // To do call api to get the case details by id to show it in the  popup
    const statusLabels: Record<number, string> = {
      1: "Active",
      2: "Inactive",
      3: "On Break",
    };

    return [
      {
        caseNumber: "C-1001",
        status: 1,
        caseType: "Accident",
        createdDate: "2026-04-18",
        lat: "30.0444",
        long: "31.2357",
        etaMinutes: "15",
        createdAt: "2026-04-18 10:30",
      },
      {
        caseNumber: "C-1002",
        status: 3,
        caseType: "Breakdown",
        createdDate: "2026-04-17",
        lat: "29.9792",
        long: "31.1342",
        etaMinutes: "0",
        createdAt: "2026-04-17 08:15",
      },
      {
        caseNumber: "C-1002",
        status: 3,
        caseType: "Breakdown",
        createdDate: "2026-04-17",
        lat: "29.9792",
        long: "31.1342",
        etaMinutes: "0",
        createdAt: "2026-04-17 08:15",
      },
      {
        caseNumber: "C-1002",
        status: 3,
        caseType: "Breakdown",
        createdDate: "2026-04-17",
        lat: "29.9792",
        long: "31.1342",
        etaMinutes: "0",
        createdAt: "2026-04-17 08:15",
      },
      {
        caseNumber: "C-1002",
        status: 3,
        caseType: "Breakdown",
        createdDate: "2026-04-17",
        lat: "29.9792",
        long: "31.1342",
        etaMinutes: "0",
        createdAt: "2026-04-17 08:15",
      },
      {
        caseNumber: "C-1002",
        status: 3,
        caseType: "Breakdown",
        createdDate: "2026-04-17",
        lat: "29.9792",
        long: "31.1342",
        etaMinutes: "0",
        createdAt: "2026-04-17 08:15",
      },
      {
        caseNumber: "C-1002",
        status: 3,
        caseType: "Breakdown",
        createdDate: "2026-04-17",
        lat: "29.9792",
        long: "31.1342",
        etaMinutes: "0",
        createdAt: "2026-04-17 08:15",
      },
    ];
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

  // ── Marker rendering ──────────────────────────────────────────────────────

  private renderSurveyors(): void {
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
        this.surveyorTableData = this.buildSurveyorRows(s);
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

  // private buildSvgIcon(svg: string): google.maps.Icon {
  //   return {
  //     url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
  //     scaledSize: new google.maps.Size(32, 32),
  //   };
  // }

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

    marker.setIcon(
      this.buildSvgIcon(
        CASE_ICON_SVG[CASE_STATUS_TO_ICON[updatedCase.status]]
      )
    );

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

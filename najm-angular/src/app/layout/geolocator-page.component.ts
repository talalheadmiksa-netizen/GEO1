import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { AsyncPipe, CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardCardsComponent } from '../features/dashboard/dashboard-cards.component';
import { FilterPanelComponent } from '../features/filters/filter-panel.component';
import { MapViewComponent } from '../features/map-view/map-view.component';
import { CasesTabComponent } from '../features/cases/cases-tab.component';
import { SurveyorsTabComponent } from '../features/surveyors/surveyors-tab.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { StateFacade } from '../core/state.facade';
import { ApiService } from '../core/api.service';
import { CaseTypeEnum, City, FiltersModel, GeoFilterLookup, LocationOption, Subzone, Zone } from '../models/domain.models';
import { firstValueFrom } from 'rxjs';
import { GeoService } from '../data-access/services/geo.service';
import { ModelService } from '../ui-system/model/model.service';
import { CaseManagementPageComponent } from '../features/cases/case-management-page.component';
import { SurveyorManagementPageComponent } from '../features/surveyors/surveyor-management-page.component';
import { CasesService } from '../features/cases/services/cases.service';
import { ConnectionStateService } from '../core/services/connection-state.service';
import { SignalRService } from '../core/signalr.service';

@Component({
  selector: 'app-geolocator-page',
  standalone: true,
  imports: [
    CommonModule, AsyncPipe,
    DashboardCardsComponent, FilterPanelComponent, MapViewComponent,
    CasesTabComponent, SurveyorsTabComponent,
    SidebarComponent
  ],
  template: `
    <div class="flex h-screen overflow-hidden bg-[#f5f7fb]">

      <!-- Left Sidebar -->
      <app-sidebar />

      <!-- Main Content -->
      <div class="flex-1 flex flex-col overflow-hidden">

        <!-- Top Header Bar -->
        <header class="dash-topbar h-16 bg-white border-b border-gray-100 px-6 flex items-center justify-between shrink-0 shadow-sm">
          <div>
            <h1 class="text-lg font-bold text-gray-900">Dashboard</h1>
            <p class="text-xs text-gray-400 mt-0.5">Najem Cases Operations Center</p>
          </div>
          <div class="flex items-center gap-3">
            <div class="relative">
              <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                   fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.35-4.35"/>
              </svg>
              <input type="text" placeholder="Search operations..."
                class="pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl
                       outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-50
                       transition-all duration-200 w-56 text-gray-700 placeholder-gray-400">
            </div>
            <button class="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center
                           text-gray-500 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
            </button>
          </div>
        </header>

        <!-- Scrollable Content Area -->
        <main class="flex-1 overflow-auto p-5 space-y-4">

          <!-- Metric Cards -->
           <div class="mb-4">
                      <app-dashboard-cards
                        [metrics]="(state.metrics$ | async) ?? state.metrics$.value"
                        [loading]="(state.metricsLoading$ | async) ?? true" />
           </div>

          

          <!-- Map Section -->
          <div class="dash-map bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-3">
            <div class="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <div>
                <h2 class="text-sm font-bold text-gray-800">Live Map View</h2>
                <p class="text-xs text-gray-400 mt-0.5">Realtime surveyor positions &amp; incident locations</p>
              </div>
             <div class="flex items-center gap-3">

<div *ngIf="connection.status$ | async as status" class="flex items-center gap-2">

<button
  (click)="onToggleConnection()"
  class="text-xs font-semibold px-5 py-2 rounded-full border transition-all duration-200 flex items-center gap-2"
  [ngClass]="statusButtonClassMap[status]"
  [disabled]="status === 'connecting'"
>
    <span class="w-4 h-4 flex items-center justify-center">
 <ng-container [ngSwitch]="status">

    <img *ngSwitchCase="'connected'" src="assets/dashboard/wifi.svg">

    <img *ngSwitchCase="'disconnected'" src="assets/dashboard/wifi-off.svg">

     <img *ngSwitchCase="'connecting'" src="assets/dashboard/wifi-sync.svg">
  

  </ng-container>

  </span>

  {{ statusLabelMap[status] }}

</button>

  <span
    class="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
    [ngClass]="statusBadgeClassMap[status]"
  >
    <span
      class="w-1.5 h-1.5 rounded-full inline-block"
      [ngClass]="statusDotClassMap[status]"
    ></span>

    {{ statusBadgeTextMap[status] }}
  </span>

</div>

</div>
 
            </div>
            <app-filter-panel
            [model]="filters"
            [lookups]="lookups"
            (changed)="onFiltersChanged($event)"
            (reset)="onReset()"
            (cityChanged)="onCityChange($event)"
            (zoneChanged)="onZoneChange($event)"
            (caseTypeChanged)="onTypeChange($event)"
            (subZoneChanged)="onSubZoneChange($event)" />

            <section #mapContainer class="my-4">
              <app-map-view #map
                [latLongCoordinate]="state.latLongCoordinate$.value"
                [surveyors]="state.surveyors$.value"
                [cases]="state.cases$.value" />
            </section>
          </div>

          <!-- Bottom: Cases | Surveyors side by side -->
          <div class="dash-table grid grid-cols-2 gap-4">

            <div class="h-[480px]">
              <app-cases-tab
                [cases]="(state.cases$ | async) ?? []"
                [loading]="(state.casesLoading$ | async) ?? true"
                [totalCount]="(state.cases$ | async)?.length ?? 0"
                [showPagination]="false"
                [infiniteScroll]="true"
                (emitSearch)="onCasesSearch($event)"
                (refresh)="state.applyFilters()" />
            </div>

            <div class="h-[480px]">
              <app-surveyors-tab
                [surveyors]="(state.surveyors$ | async) ?? []"
                [loading]="(state.surveyorsLoading$ | async) ?? true"
                [totalCount]="(state.surveyors$ | async)?.length ?? 0"
                [showPagination]="false"
                [infiniteScroll]="true"
                (emitSearch)="onSurveyorsSearch($event)"
                (refresh)="state.applyFilters()" />
            </div>

          </div>

        </main>
      </div>
    </div>
  `,
  styles: []
})
export class GeoLocatorPageComponent implements OnInit {
  @ViewChild('map') mapComponent!: MapViewComponent;

  readonly state = inject(StateFacade);
  public connection:ConnectionStateService = inject(ConnectionStateService)
  private readonly api = inject(ApiService);
  private geoService: GeoService = inject(GeoService);
  private modal: ModelService = inject(ModelService);
  private casesServices: CasesService = inject(CasesService);
  private signalR:SignalRService = inject(SignalRService)


  filters: FiltersModel = this.state.filters$.value;
  lookups: GeoFilterLookup = { cities: [], zones: [], subzones: [], casesType: [] };

  async ngOnInit(): Promise<void> {
    await this.loadCasesType();

    await this.loadCities();
    await this.loadCasesTypes();

    await this.restoreFiltersFromState();
    await this.state.initialize();
    this.state.initDefaultFilters();

  }
  private async loadCasesType(): Promise<void> {
    this.lookups.casesType = this.geoService.getCaseTypes();
  }
  private async loadCities(): Promise<void> {
    this.lookups.cities = await firstValueFrom(this.geoService.getCities());
  }

  private async loadCasesTypes(): Promise<void> {
    this.lookups.casesType = await firstValueFrom(this.casesServices.getCasesType());
  }

  private async restoreFiltersFromState(): Promise<void> {
    const saved = this.state.filters$.value;
    this.filters = { ...saved };

    if (!saved.cityId) return;
    const city = this.lookups.cities.find(c => c.id === saved.cityId);
    if (!city) return;

    this.filters.city = city as any;
    this.state.latLongCoordinate$.next({ lat: city.latitude, long: city.longitude });
    this.lookups.zones = await firstValueFrom(this.geoService.getZones(city.id));

    if (!saved.zoneId) return;
    const zone = this.lookups.zones.find(z => z.id === saved.zoneId);
    if (!zone) return;

    this.filters.zone = zone as any;
    this.state.latLongCoordinate$.next({ lat: zone.latitude, long: zone.longitude });
    this.lookups.subzones = await firstValueFrom(this.geoService.getSubzones(zone.id));

    if (!saved.subzoneId) return;
    const subzone = this.lookups.subzones.find(sz => sz.id === saved.subzoneId);
    if (!subzone) return;

    this.filters.subzone = subzone as any;
    this.state.latLongCoordinate$.next({ lat: subzone.latitude, long: subzone.longitude });
  }

  async onFiltersChanged(filters: FiltersModel): Promise<void> {
    this.filters = filters;
    this.state.setFilters(filters);
    await this.state.applyFilters();
  }

  async onCityChange(city: City): Promise<void> {
    this.filters.cityId = city.id;
    this.filters.zone = null;
    this.filters.subzone = null;
    this.filters.zoneId = 0;
    this.filters.subzoneId = 0;

    this.lookups.zones = [];
    this.lookups.subzones = [];

    this.state.setFilters({ ...this.filters });

    if (!city.id) return;

    this.state.latLongCoordinate$.next({ lat: city.latitude, long: city.longitude });
    this.lookups.zones = await firstValueFrom(this.geoService.getZones(city.id));
    await this.state.applyFilters();
  }
  async onTypeChange(caseType: CaseTypeEnum): Promise<void> {
    this.filters.caseType = caseType;
    this.state.setFilters({ ...this.filters });
    await this.state.applyFilters();
  }
  async onZoneChange(zone: Zone): Promise<void> {
    this.filters.zoneId = zone.id;
    this.filters.subzone = null;
    this.filters.subzoneId = 0;

    this.lookups.subzones = [];

    this.state.setFilters({ ...this.filters });

    if (!zone?.id || zone?.id === 0) return;
    this.state.latLongCoordinate$.next({ lat: zone.latitude, long: zone.longitude });
    this.lookups.subzones = await firstValueFrom(this.geoService.getSubzones(zone.id));
    await this.state.applyFilters();
  }

  async onSubZoneChange(subZone: Subzone): Promise<void> {
    this.filters.subzoneId = subZone.id;
    this.state.setFilters({ ...this.filters });
    await this.state.applyFilters();

    if (!subZone?.id || subZone?.id === 0) return;
    this.state.latLongCoordinate$.next({ lat: subZone.latitude, long: subZone.longitude });
  }

  async onCasesSearch(query: string): Promise<void> {
    await this.state.applyCasesFilter(query);
  }

  async onSurveyorsSearch(query: string): Promise<void> {
    await this.state.applySurveyorsFilter(query);
  }


  async onReset(): Promise<void> {
    this.state.initDefaultFilters();

    this.lookups.zones = [];
    this.lookups.subzones = [];

    const defaultCity = this.lookups.cities.find(c => c.id === 3) ?? null;
    this.filters = { ...this.state.filters$.value, city: defaultCity as any, zone: null, subzone: null };

    if (defaultCity) {
      this.state.latLongCoordinate$.next({ lat: defaultCity.latitude, long: defaultCity.longitude });
      this.lookups.zones = await firstValueFrom(this.geoService.getZones(3));
    }
    await this.state.applyFilters();
    this.state.latLongCoordinate$.next({ selectedSurveyorId: "", lat: 24.7136, long: 46.6753 });

  }

  async createCase() {

    const modalRef = this.modal.open({
      title: 'Create Case',
      component: CaseManagementPageComponent,
      size: 'lg',
      data: {}
    });

    const result = await modalRef.result;

    if (result) {
      console.log('NEW CASE:', result);
    }
  }

  async createSurveyor() {

    const modalRef = this.modal.open({
      title: 'Create Surveyor',
      component: SurveyorManagementPageComponent,
      size: 'lg'
    });

    const result = await modalRef.result;

    if (result) {
      console.log('NEW Sur:', result);
    }
  }

  onToggleConnection() {
  const status = this.connection.status;

  if (status === 'connected') {
    this.signalR.disconnect();
  } else if (status === 'disconnected') {
    this.signalR.connect();
  }
}


statusLabelMap: Record<string, string> = {
  connected: 'Disconnect',
  connecting: 'Connecting...',
  disconnected: 'Connect'
};

statusIconMap: Record<string, string> = {
  connected: 'wifi',
  disconnected: 'wifi-off',
  connecting: 'loader'
};

statusBadgeTextMap: Record<string, string> = {
  connected: 'Online',
  connecting: 'Reconnecting...',
  disconnected: 'Offline'
};

statusButtonClassMap: Record<string, string> = {
  connected: 'border-red-500 text-red-500 hover:bg-red-50',
  connecting: 'border-gray-300 text-gray-400 cursor-not-allowed opacity-70',
  disconnected: 'border-emerald-500 text-emerald-600 hover:bg-emerald-50'
};

statusBadgeClassMap: Record<string, string> = {
  connected: 'text-emerald-600 bg-emerald-50',
  connecting: 'text-yellow-600 bg-yellow-50',
  disconnected: 'text-red-600 bg-red-50'
};

statusDotClassMap: Record<string, string> = {
  connected: 'bg-emerald-500 animate-pulse',
  connecting: 'bg-yellow-500 animate-pulse',
  disconnected: 'bg-red-500'
};
}

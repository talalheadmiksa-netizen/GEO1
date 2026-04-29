import { Component, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { AsyncPipe, CommonModule } from '@angular/common';

import { CasesTabComponent, CaseManagementPageComponent } from '../../../cases';
import { SurveyorsTabComponent } from '../../../surveyors/components/surveyors-tab/surveyors-tab.component';
import { SidebarComponent } from '../../../../layout/sidebar/sidebar.component';
import { StateFacade } from '../../../../core/state.facade';
import { ApiService } from '../../../../core/api.service';
import { CaseTypeEnum, City, FiltersModel, GeoFilterLookup, Subzone, Zone } from '../../../../shared/models/domain.models';
import { Subscription, firstValueFrom } from 'rxjs';
import { GeoService } from '../../../../data-access/services/geo.service';
import { ModelService } from '../../../../ui-system/model/model.service';
import { ConnectionStateService } from '../../../../core/services/connection-state.service';
import { SignalRService } from '../../../../core/signalr.service';
import { LanguageService, Lang } from '../../../../core/language.service';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { AppPageHeaderComponent } from '../../../../layout/app-page-header/app-page-header.component';
import { DashboardCardsComponent } from '../dashboard-cards/dashboard-cards.component';
import { FilterPanelComponent } from '../filters/filter-panel.component';
import { MapViewComponent } from '../map-view/map-view.component';
import { SurveyorManagementPageComponent } from '../../../surveyors/components/surveyor-management-page/surveyor-management-page.component';

@Component({
  selector: 'app-geolocator-page',
  standalone: true,
  imports: [
    CommonModule, AsyncPipe, TranslatePipe,
    DashboardCardsComponent, FilterPanelComponent, MapViewComponent,
    CasesTabComponent, SurveyorsTabComponent,
    SidebarComponent, AppPageHeaderComponent
  ],
  templateUrl: './geolocator-page.component.html'
})
export class GeoLocatorPageComponent implements OnInit, OnDestroy {
  @ViewChild('map') mapComponent!: MapViewComponent;

  readonly state = inject(StateFacade);
  readonly ls = inject(LanguageService);
  public connection: ConnectionStateService = inject(ConnectionStateService);
  private readonly api = inject(ApiService);
  private geoService: GeoService = inject(GeoService);
  private modal: ModelService = inject(ModelService);
  private signalR: SignalRService = inject(SignalRService);

  openLang = false;
  private langSub?: Subscription;
  dashboardSearchQuery = '';

  setLang(lang: Lang): void {
    this.ls.setLanguage(lang);
    this.openLang = false;
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }


  filters: FiltersModel = this.state.filters$.value;
  lookups: GeoFilterLookup = { cities: [], zones: [], subzones: [], casesType: [] };

  async ngOnInit(): Promise<void> {
    this.buildCaseTypes();
    this.langSub = this.ls.translations$.subscribe(() => this.buildCaseTypes());

    await this.loadCities();

    await this.restoreFiltersFromState();
    await this.state.initialize();
    this.state.initDefaultFilters();
  }

  private buildCaseTypes(): void {
    this.lookups = {
      ...this.lookups,
      casesType: [
        { id: CaseTypeEnum.Normal, name: this.ls.instant('cases.typeNormal'), nameAr: this.ls.instant('cases.typeNormal'), latitude: 0, longitude: 0 },
        { id: CaseTypeEnum.RMS,    name: this.ls.instant('cases.typeRMS'),    nameAr: this.ls.instant('cases.typeRMS'),    latitude: 0, longitude: 0 },
      ]
    };
  }

  private async loadCities(): Promise<void> {
    this.lookups.cities = await firstValueFrom(this.geoService.getCities());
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

  async onDashboardSearch(query: string): Promise<void> {
    this.dashboardSearchQuery = query;
    await Promise.all([
      this.state.applyCasesFilter(query),
      this.state.applySurveyorsFilter(query),
    ]);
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
      size: 'xl',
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
      size: 'xl'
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

  get statusLabelMap(): Record<string, string> {
    return {
      connected: this.ls.instant('dashboard.disconnect'),
      connecting: this.ls.instant('dashboard.connectingDots'),
      disconnected: this.ls.instant('dashboard.connect')
    };
  }

  statusIconMap: Record<string, string> = {
    connected: 'wifi',
    disconnected: 'wifi-off',
    connecting: 'loader'
  };

  get statusBadgeTextMap(): Record<string, string> {
    return {
      connected: this.ls.instant('dashboard.online'),
      connecting: this.ls.instant('dashboard.reconnecting'),
      disconnected: this.ls.instant('dashboard.offline')
    };
  }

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

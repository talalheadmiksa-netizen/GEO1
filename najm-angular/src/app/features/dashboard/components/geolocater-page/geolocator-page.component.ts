import { CommonModule, AsyncPipe } from '@angular/common';
import { Component, OnInit, OnDestroy, ViewChild, inject } from '@angular/core';
import { Subscription, firstValueFrom } from 'rxjs';
import {
  StateFacade,
  LanguageService,
  ConnectionStateService,
  ApiService,
  SignalRService,
  Lang,
} from '../../../../core';
import { GeoService } from '../../../../data-access/services/geo.service';
import { SidebarComponent, AppPageHeaderComponent } from '../../../../layout';
import {
  TranslatePipe,
  FiltersModel,
  GeoFilterLookup,
  CaseTypeEnum,
  City,
  Zone,
  Subzone,
} from '../../../../shared';
import { ModelService } from '../../../../ui-system';
import { CasesTabComponent, CaseManagementPageComponent } from '../../../cases';
import { SurveyorsTabComponent, SurveyorManagementPageComponent } from '../../../surveyors';
import { ConnectionStatusHelper } from '../../helpers/connection-status.helper';
import { DashboardCardsComponent } from '../dashboard-cards/dashboard-cards.component';
import { FilterPanelComponent } from '../filters/filter-panel.component';
import { MapViewComponent } from '../map-view/map-view.component';

@Component({
  selector: 'app-geolocator-page',
  standalone: true,
  imports: [
    CommonModule,
    AsyncPipe,
    TranslatePipe,
    DashboardCardsComponent,
    FilterPanelComponent,
    MapViewComponent,
    CasesTabComponent,
    SurveyorsTabComponent,
    SidebarComponent,
    AppPageHeaderComponent,
  ],
  templateUrl: './geolocator-page.component.html',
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

  readonly ConnectionStatusHelper = ConnectionStatusHelper;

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
        {
          id: CaseTypeEnum.Normal,
          name: this.ls.instant('cases.typeNormal'),
          nameAr: this.ls.instant('cases.typeNormal'),
          latitude: 0,
          longitude: 0,
        },
        {
          id: CaseTypeEnum.RMS,
          name: this.ls.instant('cases.typeRMS'),
          nameAr: this.ls.instant('cases.typeRMS'),
          latitude: 0,
          longitude: 0,
        },
      ],
    };
  }

  private async loadCities(): Promise<void> {
    this.lookups.cities = await firstValueFrom(this.geoService.getCities());
  }

  private async restoreFiltersFromState(): Promise<void> {
    const saved = this.state.filters$.value;
    this.filters = { ...saved };

    if (!saved.cityId) return;
    const city = this.lookups.cities.find((c) => c.id === saved.cityId);
    if (!city) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.filters.city = city as any;
    this.state.latLongCoordinate$.next({ lat: city.latitude, long: city.longitude });
    this.lookups.zones = await firstValueFrom(this.geoService.getZones(city.id));

    if (!saved.zoneId) return;
    const zone = this.lookups.zones.find((z) => z.id === saved.zoneId);
    if (!zone) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.filters.zone = zone as any;
    this.state.latLongCoordinate$.next({ lat: zone.latitude, long: zone.longitude });
    this.lookups.subzones = await firstValueFrom(this.geoService.getSubzones(zone.id));

    if (!saved.subzoneId) return;
    const subzone = this.lookups.subzones.find((sz) => sz.id === saved.subzoneId);
    if (!subzone) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    await Promise.all([this.state.applyCasesFilter(query), this.state.applySurveyorsFilter(query)]);
  }

  async onReset(): Promise<void> {
    this.state.initDefaultFilters();

    this.lookups.zones = [];
    this.lookups.subzones = [];

    const defaultCity = this.lookups.cities.find((c) => c.id === 3) ?? null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.filters = {
      ...this.state.filters$.value,
      city: defaultCity as any,
      zone: null,
      subzone: null,
    };

    if (defaultCity) {
      this.state.latLongCoordinate$.next({
        lat: defaultCity.latitude,
        long: defaultCity.longitude,
      });
      this.lookups.zones = await firstValueFrom(this.geoService.getZones(3));
    }
    await this.state.applyFilters();
    this.state.latLongCoordinate$.next({ selectedSurveyorId: '', lat: 24.7136, long: 46.6753 });
  }

  async createCase() {
    const modalRef = this.modal.open({
      title: 'Create Case',
      component: CaseManagementPageComponent,
      size: 'xl',
      data: {},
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
      size: 'xl',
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
}

import { Component, OnInit, ViewChild, inject } from '@angular/core';
import { AsyncPipe, CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardCardsComponent } from '../features/dashboard/dashboard-cards.component';
import { FilterPanelComponent } from '../features/filters/filter-panel.component';
import { MapViewComponent } from '../features/map-view/map-view.component';
import { CasesTabComponent } from '../features/cases/cases-tab.component';
import { SurveyorsTabComponent } from '../features/surveyors/surveyors-tab.component';
import { LegendTabComponent } from '../features/legend/legend-tab.component';
import { StateFacade } from '../core/state.facade';
import { ApiService } from '../core/api.service';
import { CaseTypeEnum, City, FiltersModel, GeoFilterLookup, LocationOption, Subzone, Zone } from '../models/domain.models';
import { firstValueFrom } from 'rxjs';
import { GeoService } from '../data-access/services/geo.service';
import { ModelService } from '../ui-system/model/model.service';
import { CaseManagementPageComponent } from '../features/cases/case-management-page.component';
import { SurveyorManagementPageComponent } from '../features/surveyors/surveyor-management-page.component';
import { CasesService } from '../features/cases/services/cases.service';

@Component({
  selector: 'app-geolocator-page',
  standalone: true,
  imports: [CommonModule, AsyncPipe, RouterLink, RouterLinkActive, DashboardCardsComponent, FilterPanelComponent, MapViewComponent, CasesTabComponent, SurveyorsTabComponent, LegendTabComponent],
  template: `
    <div class="shell">
      <header class="topbar">
        <div>
          <div class="eyebrow">Najm GeoLocator</div>
          <h1>Real-time Accident Operations Console</h1>
        </div>
        // <nav>
        //   <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Operations</a>
        //   <button (click)="createCase()" >Create Case</button>
        //   <button (click)="createSurveyor()">Create Surveyor</button>
        // </nav>
      </header>

      <app-dashboard-cards [metrics]="(state.metrics$ | async) ?? state.metrics$.value" />
      <app-filter-panel [model]="filters" [lookups]="lookups" (changed)="onFiltersChanged($event)" (reset)="onReset()"
       (cityChanged)="onCityChange($event)"
       (zoneChanged)="onZoneChange($event)"
       (subZoneChanged)="onSubZoneChange($event)" />

      <section #mapContainer class="grid grid-cols-1">
        <!-- <app-map-view  /> -->
        <app-map-view #map
          [latLongCoordinate] = "state.latLongCoordinate$.value" [surveyors]="state.surveyors$.value" [cases]="state.cases$.value" />
        <div class="grid grid-cols-2 gap-2 mt-4 items-stretch auto-rows-fr">
          <app-cases-tab
            [cases]="(state.cases$ | async) ?? []"
            [currentPage]="(state.casesPagination$ | async)?.currentPage ?? 1"
            [totalPages]="(state.casesPagination$ | async)?.totalPages ?? 1"
            [totalCount]="(state.casesPagination$ | async)?.totalCount ?? 0"
            [pageSize]="state.pageSize"
            (emitSearch)="onCasesSearch($event)"
            (pageChange)="onCasesPageChange($event)" />
          <app-surveyors-tab
            [surveyors]="(state.surveyors$ | async) ?? []"
            [page]="(state.surveyorsPagination$ | async)?.currentPage ?? 1"
            [totalPages]="(state.surveyorsPagination$ | async)?.totalPages ?? 1"
            [totalCount]="(state.surveyorsPagination$ | async)?.totalCount ?? 0"
            [pageSize]="state.pageSize"
            (emitSearch)="onSurveyorsSearch($event)"
            (pageChangEmitter)="onSurveyorsPageChange($event)" />
          <app-legend-tab />
        </div>
      </section>
    </div>
  `,
  styles: [`.shell{padding:20px;display:grid;gap:16px}.topbar{display:flex;justify-content:space-between;align-items:end}.eyebrow{text-transform:uppercase;font-size:12px;font-weight:800;color:var(--brand);letter-spacing:.12em}h1{margin:4px 0 0;font-size:30px}nav{display:flex;gap:10px}nav a, nav button{text-decoration:none;padding:10px 14px;border-radius:12px;background:#fff;border:1px solid var(--line);color:var(--text);font-weight:700}nav a.active{background:var(--brand);color:#fff}.grid-1{display:grid;grid-template-columns:minmax(0,2fr) minmax(360px,1fr);gap:16px;align-items:start}.tabs{display:grid;gap:16px}@media(max-width:1200px){.grid-1{grid-template-columns:1fr}.topbar{align-items:start;gap:16px;flex-direction:column}}`]
})
export class GeoLocatorPageComponent implements OnInit {
  @ViewChild('map') mapComponent!: MapViewComponent;

  readonly state = inject(StateFacade);
  private readonly api = inject(ApiService);
  private geoService: GeoService = inject(GeoService);
  private modal: ModelService = inject(ModelService);
  private casesServices: CasesService = inject(CasesService);


  filters: FiltersModel = this.state.filters$.value;
  lookups: GeoFilterLookup = { cities: [], zones: [], subzones: [], casesType: [] };

  async ngOnInit(): Promise<void> {
    await this.loadCasesType();

    await this.loadCities();
    await this.loadCasesTypes();

    await this.restoreFiltersFromState();
    await this.state.initialize();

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

  async onCasesPageChange(page: number): Promise<void> {
    await this.state.changeCasesPage(page);
  }

  async onSurveyorsPageChange(page: number): Promise<void> {
    await this.state.changeSurveyorsPage(page);
  }

  async onReset(): Promise<void> {
    this.state.resetFilters();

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
}

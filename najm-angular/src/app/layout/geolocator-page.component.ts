import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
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

@Component({
  selector: 'app-geolocator-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, DashboardCardsComponent, FilterPanelComponent, MapViewComponent, CasesTabComponent, SurveyorsTabComponent, LegendTabComponent],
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

      <app-dashboard-cards [metrics]="state.metrics$.value" />
      <app-filter-panel [model]="filters" [lookups]="lookups" 
      (changed)="onFiltersChanged($event)"
      (reset)="onReset()"
      (cityChanged)="onCityChange($event)"
      (zoneChanged)="onZoneChange($event)" 
      (caseTypeChanged)="onCaseType($event)" 
      (subZoneChanged)="onSubZoneChange($event)" />

      <section #mapContainer class="grid grid-cols-1">
        <!-- <app-map-view  /> -->
         <app-map-view [latLongCoordinate] = "state.latLongCoordinate$.value"
          [surveyors]="state.surveyors$.value" [cases]="state.cases$.value" />
        <div class="grid grid-cols-2 gap-2 mt-4 items-stretch auto-rows-fr">
          <app-cases-tab [cases]="state.cases$.value" />
          <app-surveyors-tab [surveyors]="state.surveyors$.value" />
          <app-legend-tab />
        </div>
      </section>
    </div>
  `,
  styles: [`.shell{padding:20px;display:grid;gap:16px}.topbar{display:flex;justify-content:space-between;align-items:end}.eyebrow{text-transform:uppercase;font-size:12px;font-weight:800;color:var(--brand);letter-spacing:.12em}h1{margin:4px 0 0;font-size:30px}nav{display:flex;gap:10px}nav a, nav button{text-decoration:none;padding:10px 14px;border-radius:12px;background:#fff;border:1px solid var(--line);color:var(--text);font-weight:700}nav a.active{background:var(--brand);color:#fff}.grid-1{display:grid;grid-template-columns:minmax(0,2fr) minmax(360px,1fr);gap:16px;align-items:start}.tabs{display:grid;gap:16px}@media(max-width:1200px){.grid-1{grid-template-columns:1fr}.topbar{align-items:start;gap:16px;flex-direction:column}}`]
})
export class GeoLocatorPageComponent implements OnInit {
  readonly state = inject(StateFacade);
  private readonly api = inject(ApiService);
  private geoService: GeoService = inject(GeoService)
  private modal: ModelService = inject(ModelService)
  filters: FiltersModel = this.state.filters$.value;
  lookups: GeoFilterLookup = { cities: [], zones: [], subzones: [], casesType: [] };

  async ngOnInit(): Promise<void> {
    await this.loadCasesType();

    await this.loadCities();
    await this.state.initialize();

  }
  private async loadCasesType(): Promise<void> {
    this.lookups.casesType = this.geoService.getCaseTypes();
  }
  private async loadCities(): Promise<void> {
    this.lookups.cities = await firstValueFrom(this.geoService.getCities());
  }
  onFiltersChanged(filters: FiltersModel): void {
    this.filters = filters;
    this.state.setFilters(filters);

  }

  onCaseType(caseType: CaseTypeEnum): void {

  }

  async onCityChange(city: City): Promise<void> {
    this.filters.cityId = city.id;
    this.lookups.zones = [];
    this.lookups.subzones = [];
    this.filters.zoneId = 0;
    this.filters.subzoneId = 0;

    if (!city.id) return;

    this.state.latLongCoordinate$.next({ lat: city.latitude, long: city.longitude });
    this.lookups.zones = await firstValueFrom(
      this.geoService.getZones(city.id)
    );
  }

  async onZoneChange(zone: Zone): Promise<void> {
    this.filters.zoneId = zone.id;

    this.lookups.subzones = [];
    this.filters.subzoneId = 0;

    if (!zone?.id || zone?.id === 0) return;
    this.state.latLongCoordinate$.next({ lat: zone.latitude, long: zone.longitude });
    this.lookups.subzones = await firstValueFrom(
      this.geoService.getSubzones(zone.id)
    );
  }
  async onSubZoneChange(subZone: Subzone): Promise<void> {
    this.filters.subzoneId = subZone.id;


    if (!subZone?.id || subZone?.id === 0) return;
    this.state.latLongCoordinate$.next({ lat: subZone.latitude, long: subZone.longitude });

  }

  onReset(): void {
    this.filters = { cityId: 3, zoneId: 0, subzoneId: 0, caseType: 'All' };
    this.filters.caseType = 'All';
    this.state.setFilters(this.filters);
    this.state.latLongCoordinate$.next({ lat: 24.7136, long: 46.6753 });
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

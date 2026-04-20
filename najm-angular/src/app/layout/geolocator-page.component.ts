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
import { FiltersModel, GeoFilterLookup } from '../models/domain.models';
import { firstValueFrom, switchMap, take } from 'rxjs';
import { GeoService } from '../data-access/services/geo.service';
import { ModelService } from '../ui-system/model/model.service';
import { CaseManagementPageComponent } from '../features/cases/case-management-page.component';
import { SurveyorManagementPageComponent } from '../features/surveyors/surveyor-management-page.component';
import { GetSurveyorsParams, SurveyorsService } from '../features/surveyors/services/surveyors.service';
import { CasesService, GetCasesParams } from '../features/cases/services/cases.service';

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
        <nav>
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Operations</a>
          <button (click)="createCase()" >Create Case</button>
          <button (click)="createSurveyor()">Create Surveyor</button>
        </nav>
      </header>

      <app-dashboard-cards [metrics]="state.metrics$.value" />
      <app-filter-panel [model]="filters" [lookups]="lookups" (changed)="onFiltersChanged($event)" (reset)="onReset()" (cityChanged)="onCityChange($event)"
  (zoneChanged)="onZoneChange($event)" />

      <section class="grid grid-cols-1">
        <!-- <app-map-view [surveyors]="state.surveyors$.value" [cases]="state.cases$.value" /> -->
         <app-map-view  />
        <div class="grid grid-cols-2 gap-2 mt-4 items-stretch auto-rows-fr">
          <app-cases-tab [cases]="state.cases$.value" (emitSearch)="searchCases($event)" />
          <app-surveyors-tab [surveyors]="state.surveyors$.value" (emitSearch)="search($event)" [page]="page" [totalPages]="totalPages" (pageChangEmitter)="onPageChange($event)" />
          <app-legend-tab />
        </div>
      </section>
    </div>
  `,
  styles: [`.shell{padding:20px;display:grid;gap:16px}.topbar{display:flex;justify-content:space-between;align-items:end}.eyebrow{text-transform:uppercase;font-size:12px;font-weight:800;color:var(--brand);letter-spacing:.12em}h1{margin:4px 0 0;font-size:30px}nav{display:flex;gap:10px}nav a, nav button{text-decoration:none;padding:10px 14px;border-radius:12px;background:#fff;border:1px solid var(--line);color:var(--text);font-weight:700}nav a.active{background:var(--brand);color:#fff}.grid-1{display:grid;grid-template-columns:minmax(0,2fr) minmax(360px,1fr);gap:16px;align-items:start}.tabs{display:grid;gap:16px}@media(max-width:1200px){.grid-1{grid-template-columns:1fr}.topbar{align-items:start;gap:16px;flex-direction:column}}`]
})
export class GeoLocatorPageComponent implements OnInit {
  readonly state = inject(StateFacade);
  private geoService:GeoService = inject(GeoService)
  private modal: ModelService = inject(ModelService)
  private surveyorsService = inject(SurveyorsService);
  private casesService = inject(CasesService);
  filters: FiltersModel = this.state.filters$.value;
  lookups: GeoFilterLookup = { cities: [{ id: 3, name: 'Riyadh' }], zones: [], subzones: [] , casesType:[] };

  allSurveyors: any[] = [];
surveyors: any[] = [];

page = 1;
pageSize = 10;
totalItems = 0;
totalPages = 0;
  async ngOnInit(): Promise<void> {
    await this.loadCities();
    await this.loadCasesTypes()
    await this.state.initialize();
  }

  private async loadCities(): Promise<void> {
  this.lookups.cities = await firstValueFrom(
    this.geoService.getCities()
  );
}

 private async loadCasesTypes(): Promise<void> {
  this.lookups.casesType = await firstValueFrom(
    this.casesService.getCasesType()
  );
}
onFiltersChanged(filters: FiltersModel) {
  this.state.setFilters(filters);
  this.triggerSurveyorsLoad()
}


  async onCityChange(cityId: number): Promise<void> {
  this.filters.cityId = cityId;

  this.lookups.zones = [];
  this.lookups.subzones = [];

  this.filters.zoneId = 0;
  this.filters.subzoneId = 0;

  if (!cityId) return;

  this.lookups.zones = await firstValueFrom(
    this.geoService.getZones(cityId)
  );
this.state.setFilters({ cityId });
  this.triggerSurveyorsLoad()


}

async onZoneChange(zoneId: number): Promise<void> {
  this.filters.zoneId = zoneId;

  this.lookups.subzones = [];
  this.filters.subzoneId = 0;

  if (!zoneId || zoneId === 0) return;

  this.lookups.subzones = await firstValueFrom(
    this.geoService.getSubzones(zoneId)
  );
 this.state.setFilters({ zoneId, subzoneId: 0 });
   this.triggerSurveyorsLoad()

}
  onReset(): void {
    this.filters = { cityId: 3, zoneId: 0 , subzoneId: 0, caseType: 'Normal' };

    this.state.setFilters(this.filters);
    this.searchText = '';

      this.triggerSurveyorsLoad()

    
  }

async createCase() {

  const modalRef = this.modal.open({
    title: 'Create Case',
    component: CaseManagementPageComponent,
    size: 'lg',
    data: { }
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
    size: 'lg'  });

  const result = await modalRef.result;

  if (result) {
    console.log('NEW Sur:', result);
  }
}

private searchText = '';
search(text: string) {
  this.searchText = text;
  this.triggerSurveyorsLoad();
}

private casesSearchText = '';
searchCases(text: string) {
  this.casesSearchText = text;
  this.triggerCasesLoad();
}

private triggerCasesLoad(): void {
  this.state.filters$.pipe(take(1)).subscribe(filters => {
    const params: GetCasesParams = {
      cityId: filters.cityId ?? undefined,
      zoneId: filters.zoneId || undefined,
      subZoneId: filters.subzoneId || undefined,
      search: this.casesSearchText || undefined
    };

    this.casesService.getCases(params).subscribe(res => {
      this.state.setCases(res);
    });
  });
}

private triggerSurveyorsLoad(): void {
  this.state.filters$.pipe(take(1)).subscribe(filters => {

    const params: GetSurveyorsParams = {
      cityId: filters.cityId ?? undefined,
      zoneId: filters.zoneId || undefined,
      subZoneId: filters.subzoneId || undefined,
      search: this.searchText || undefined 
    };

    this.surveyorsService.getSurveyors(params)
      .subscribe(res => {
        // this.surveyors = res.items;
        this.state.setSurveyors(res)
         this.allSurveyors = res.items; 
        this.totalItems = res.items.length;

        this.applyPagination()

      });

  });

  
}

applyPagination(): void {
  const start = (this.page - 1) * this.pageSize;
  const end = start + this.pageSize;

  this.surveyors = this.allSurveyors.slice(start, end);
}

onPageChange(page: number) {
  this.page = page;
  this.applyPagination();
}


}

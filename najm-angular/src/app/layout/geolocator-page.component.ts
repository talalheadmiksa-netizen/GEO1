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
import { firstValueFrom } from 'rxjs';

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
          <a routerLink="/cases" routerLinkActive="active">Create Case</a>
          <a routerLink="/surveyors" routerLinkActive="active">Create Surveyor</a>
        </nav>
      </header>

      <app-dashboard-cards [metrics]="state.metrics$.value" />
      <app-filter-panel [model]="filters" [lookups]="lookups" (changed)="onFiltersChanged($event)" (reset)="onReset()" />

      <section class="grid">
        <app-map-view [surveyors]="state.surveyors$.value" [cases]="state.cases$.value" />
        <div class="tabs">
          <app-cases-tab [cases]="state.cases$.value" />
          <app-surveyors-tab [surveyors]="state.surveyors$.value" />
          <app-legend-tab />
        </div>
      </section>
    </div>
  `,
  styles: [`.shell{padding:20px;display:grid;gap:16px}.topbar{display:flex;justify-content:space-between;align-items:end}.eyebrow{text-transform:uppercase;font-size:12px;font-weight:800;color:var(--brand);letter-spacing:.12em}h1{margin:4px 0 0;font-size:30px}nav{display:flex;gap:10px}nav a{text-decoration:none;padding:10px 14px;border-radius:12px;background:#fff;border:1px solid var(--line);color:var(--text);font-weight:700}nav a.active{background:var(--brand);color:#fff}.grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(360px,1fr);gap:16px;align-items:start}.tabs{display:grid;gap:16px}@media(max-width:1200px){.grid{grid-template-columns:1fr}.topbar{align-items:start;gap:16px;flex-direction:column}}`]
})
export class GeoLocatorPageComponent implements OnInit {
  readonly state = inject(StateFacade);
  private readonly api = inject(ApiService);
  filters: FiltersModel = this.state.filters$.value;
  lookups: GeoFilterLookup = { cities: [{ id: '3', name: 'Riyadh' }], zones: [], subzones: [] };

  async ngOnInit(): Promise<void> {
    // this.lookups = await firstValueFrom(this.api.getLookups()); // TO DO GET LOOKUPS
    await this.state.initialize();
  }

  onFiltersChanged(filters: FiltersModel): void {
    this.filters = filters;
    this.state.setFilters(filters);
  }

  onReset(): void {
    this.filters = { cityId: '3', zoneId: 'all', subzoneId: 'all', caseType: 'Normal' };
    this.state.setFilters(this.filters);
  }
}

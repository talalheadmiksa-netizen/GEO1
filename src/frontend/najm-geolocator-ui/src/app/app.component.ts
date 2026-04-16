import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'najm-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <div class="page-shell">
      <div class="panel padded row" style="justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:1.2rem;font-weight:700">Najm GeoLocator</div>
          <small>Real-time operational command view for the POC.</small>
        </div>
        <div class="row">
          <a routerLink="/" style="color:var(--text);text-decoration:none">Geo Locator</a>
          <a routerLink="/cases/new" style="color:var(--text);text-decoration:none">Create Case</a>
          <a routerLink="/surveyors/new" style="color:var(--text);text-decoration:none">Create Surveyor</a>
        </div>
      </div>
      <router-outlet></router-outlet>
    </div>
  `
})
export class AppComponent {}

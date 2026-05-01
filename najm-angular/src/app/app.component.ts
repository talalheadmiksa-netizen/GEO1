import { Component, inject } from '@angular/core';
import {
  Router,
  NavigationStart,
  NavigationEnd,
  NavigationCancel,
  NavigationError,
  RouterOutlet,
} from '@angular/router';

import { LoaderComponent } from './layout/loader/loader.component';
import { LoaderService } from './core/services/loader.service';
import { ThemeService } from './core/services/theme.service';
import { SimulatorPageComponent } from './features/simulator/components/simulator-page/simulator-page.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, LoaderComponent, SimulatorPageComponent],
  template: `
    <app-loader></app-loader>
    <div [hidden]="isSimulatorRoute">
      <router-outlet />
    </div>

    @if (simulatorMounted) {
      <app-simulator-page [hidden]="!isSimulatorRoute"></app-simulator-page>
    }
  `,
})
export class AppComponent {
  private router: Router = inject(Router);
  private loader: LoaderService = inject(LoaderService);
  private theme: ThemeService = inject(ThemeService);
  isSimulatorRoute = false;
  simulatorMounted = false;

  constructor() {
    this.theme.init();
    this.updateSimulatorVisibility(this.router.url);

    this.router.events.subscribe((event) => {
      // START loader on navigation
      if (event instanceof NavigationStart) {
        this.loader.start();
      }

      //  STOP loader on navigation end/cancel/error
      if (event instanceof NavigationEnd) {
        this.updateSimulatorVisibility(event.urlAfterRedirects);
        this.loader.complete();
      }

      if (event instanceof NavigationCancel || event instanceof NavigationError) {
        this.loader.complete();
      }
    });
  }

  private updateSimulatorVisibility(url: string): void {
    const cleanUrl = url.split('?')[0].split('#')[0];
    this.isSimulatorRoute = cleanUrl === '/simulator' || cleanUrl.startsWith('/simulator/');
    if (this.isSimulatorRoute) {
      this.simulatorMounted = true;
    }
  }
}

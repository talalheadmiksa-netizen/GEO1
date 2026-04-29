import { Component } from '@angular/core';
import {
  Router,
  NavigationStart,
  NavigationEnd,
  NavigationCancel,
  NavigationError,
  RouterOutlet
} from '@angular/router';

import { LoaderComponent } from './layout/loader/loader.component';
import { LoaderService } from './core/services/loader.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, LoaderComponent],
  template: `
    <app-loader></app-loader>
    <router-outlet />
  `
})
export class AppComponent {

  constructor(
    private router: Router,
    private loader: LoaderService
  ) {

    this.router.events.subscribe(event => {

      // 🚀 START loader on navigation
      if (event instanceof NavigationStart) {
        this.loader.start();
      }

      // ✅ STOP loader on navigation end/cancel/error
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.loader.complete();
      }

    });
  }
}
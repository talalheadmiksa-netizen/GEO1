import { Routes } from '@angular/router';
import { GeoLocatorPageComponent } from './layout/geolocator-page.component';
import { CaseManagementPageComponent } from './features/cases/case-management-page.component';
import { SurveyorManagementPageComponent } from './features/surveyors/surveyor-management-page.component';
import { PublicLayoutComponent } from './layout/public-layout/public-layout.component';
import { authGuard, noAuthGuard } from './core/auth.guard';

export const APP_ROUTES: Routes = [
  { path: '', redirectTo: 'landing', pathMatch: 'full' },

  // Public routes
  { path: 'landing', canActivate: [noAuthGuard], component: PublicLayoutComponent },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component')
        .then(m => m.LoginComponent)
  },

  // Protected routes
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: GeoLocatorPageComponent },
      { path: 'cases', component: CaseManagementPageComponent },
      { path: 'surveyors', component: SurveyorManagementPageComponent },
    ]
  },

  { path: '**', redirectTo: 'login' }
];

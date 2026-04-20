import { Routes } from '@angular/router';
import { GeoLocatorPageComponent } from './layout/geolocator-page.component';
import { CaseManagementPageComponent } from './features/cases/case-management-page.component';
import { SurveyorManagementPageComponent } from './features/surveyors/surveyor-management-page.component';
import { PublicLayoutComponent } from './layout/public-layout/public-layout.component';

export const APP_ROUTES: Routes = [
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/landing/landing-page/landing-page.component')
            .then(m => m.LandingPageComponent)
      },
      // لاحقًا:
      // { path: 'login', loadComponent: ... }
    ]
  },
  { path: '', component: GeoLocatorPageComponent },
  { path: 'cases', component: CaseManagementPageComponent },
  { path: 'surveyors', component: SurveyorManagementPageComponent },
  { path: '**', redirectTo: '' }
];

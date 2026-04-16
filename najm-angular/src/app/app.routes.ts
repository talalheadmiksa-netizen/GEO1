import { Routes } from '@angular/router';
import { GeoLocatorPageComponent } from './layout/geolocator-page.component';
import { CaseManagementPageComponent } from './features/cases/case-management-page.component';
import { SurveyorManagementPageComponent } from './features/surveyors/surveyor-management-page.component';

export const APP_ROUTES: Routes = [
  { path: '', component: GeoLocatorPageComponent },
  { path: 'cases', component: CaseManagementPageComponent },
  { path: 'surveyors', component: SurveyorManagementPageComponent },
  { path: '**', redirectTo: '' }
];

import { Routes } from '@angular/router';
import { GeoLocatorPageComponent } from './features/geo-locator/geo-locator-page.component';
import { CaseManagementPageComponent } from './features/case-management/case-management-page.component';
import { SurveyorManagementPageComponent } from './features/surveyor-management/surveyor-management-page.component';

export const routes: Routes = [
  { path: '', component: GeoLocatorPageComponent },
  { path: 'cases/new', component: CaseManagementPageComponent },
  { path: 'surveyors/new', component: SurveyorManagementPageComponent }
];

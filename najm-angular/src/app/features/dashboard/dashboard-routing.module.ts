import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GeoLocatorPageComponent } from './components/geolocater-page/geolocator-page.component';

const routes: Routes = [
  { path: '', component: GeoLocatorPageComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DashboardRoutingModule {}

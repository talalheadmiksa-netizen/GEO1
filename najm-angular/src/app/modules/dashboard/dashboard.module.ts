import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardRoutingModule } from './dashboard-routing.module';
import { GeoLocatorPageComponent } from '../../layout/geolocator-page.component';

@NgModule({
  imports: [
    CommonModule,
    DashboardRoutingModule,
    GeoLocatorPageComponent
  ]
})
export class DashboardModule {}

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SimulatorRoutingModule } from './simulator-routing.module';
import { SimulatorPageComponent } from './components/simulator-page/simulator-page.component';

@NgModule({
  imports: [CommonModule, SimulatorRoutingModule, SimulatorPageComponent],
})
export class SimulatorModule {}

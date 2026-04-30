import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SimulatorRoutingModule } from './simulator-routing.module';
import { SimulatorRoutePlaceholderComponent } from './components/simulator-route-placeholder/simulator-route-placeholder.component';

@NgModule({
  imports: [CommonModule, SimulatorRoutingModule, SimulatorRoutePlaceholderComponent],
})
export class SimulatorModule {}

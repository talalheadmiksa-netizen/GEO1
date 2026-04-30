import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SimulatorRoutePlaceholderComponent } from './components/simulator-route-placeholder/simulator-route-placeholder.component';

const routes: Routes = [{ path: '', component: SimulatorRoutePlaceholderComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SimulatorRoutingModule {}

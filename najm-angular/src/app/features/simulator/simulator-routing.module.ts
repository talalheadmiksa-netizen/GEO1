import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SimulatorPageComponent } from './components/simulator-page/simulator-page.component';

const routes: Routes = [{ path: '', component: SimulatorPageComponent }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SimulatorRoutingModule {}

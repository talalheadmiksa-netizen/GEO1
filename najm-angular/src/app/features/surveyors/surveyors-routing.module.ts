import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SurveyorsListComponent } from './components/surveyors-list/surveyors-list.component';

const routes: Routes = [
  { path: '', component: SurveyorsListComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SurveyorsRoutingModule {}

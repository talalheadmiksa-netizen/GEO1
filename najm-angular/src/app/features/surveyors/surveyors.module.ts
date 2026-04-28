import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SurveyorsRoutingModule } from './surveyors-routing.module';
import { SurveyorsListComponent } from './components/surveyors-list.component';
import { SurveyorsFilterComponent } from './components/surveyors-filter.component';

@NgModule({
  imports: [
    CommonModule,
    SurveyorsRoutingModule,
    SurveyorsListComponent,
    SurveyorsFilterComponent
  ]
})
export class SurveyorModule {}

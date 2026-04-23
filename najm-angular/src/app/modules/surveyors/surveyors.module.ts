import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SurveyorsRoutingModule } from './surveyors-routing.module';
import { SurveyorsListComponent } from './surveyors-list.component';
import { SurveyorsFilterComponent } from './surveyors-filter.component';

@NgModule({
  imports: [
    CommonModule,
    SurveyorsRoutingModule,
    SurveyorsListComponent,
    SurveyorsFilterComponent
  ]
})
export class SurveyorModule {}

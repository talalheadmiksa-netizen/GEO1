import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CasesRoutingModule } from './cases-routing.module';
import { CasesListComponent } from './components/case-list/cases-list.component';
import { CasesFilterComponent } from './components/cases-filter.component';

@NgModule({
  imports: [
    CommonModule,
    CasesRoutingModule,
    CasesListComponent,
    CasesFilterComponent
  ]
})
export class CasesModule {}

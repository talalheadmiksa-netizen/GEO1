import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CasesRoutingModule } from './cases-routing.module';
import { CasesListComponent, CasesFilterComponent } from '.';

@NgModule({
  imports: [
    CommonModule,
    CasesRoutingModule,
    CasesListComponent,
    CasesFilterComponent
  ]
})
export class CasesModule {}

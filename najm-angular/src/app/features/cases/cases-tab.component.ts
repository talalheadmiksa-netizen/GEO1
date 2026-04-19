import { Component, Input, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseItem } from '../../models/domain.models';
import { SharedTableComponent, TableColumn } from '../../ui-system/shared-table.component';
import { CASES_COLUMNS } from './cases.column';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [CommonModule  , SharedTableComponent],
  template: `
    <div class="p-4 card h-full">
      
      <div class="text-base font-extrabold mb-3">Cases</div>

      <app-shared-table
        [data]="cases1"
        [columns]="columns"
        [loading]="false">
      </app-shared-table>

    </div>

    <ng-template #statusTpl let-row>
  <div class="flex items-center gap-2">
 

    <p
      class="px-2 py-1 rounded-full text-xs"
      [ngClass]="{
        'bg-green-100 text-green-700': row.status === 'Open',
        'bg-red-100 text-red-700': row.status === 'Closed'
      }">
         <span
      class="inline-block w-2 h-2 rounded-full me-1"
      [ngClass]="{
        'bg-green-500': row.status === 'Open',
        'bg-red-500': row.status === 'Closed'
      }">
    </span>

      {{ row.status }}
    </p>
  </div>
</ng-template>
  `,
})
export class CasesTabComponent implements OnInit {
  
  @Input({ required: true }) cases: CaseItem[] = [];

  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<any>;

  public columns: TableColumn[] = [];



  public ngOnInit(): void {
   this.columns = CASES_COLUMNS(
    this.openCase.bind(this),
    this.statusTpl
  );
  }
  

  cases1 = [
    {
      caseNumber: 'C-1001',
      status: 'Open',
      caseType: 'Inspection',
      assignedSurveyorId: '123',
      createdTimeUtc: new Date()
    },
    {
      caseNumber: 'C-1002',
      status: 'Closed',
      caseType: 'Valuation',
      assignedSurveyorId: '144',
      createdTimeUtc: new Date()
    },
    {
      caseNumber: 'C-1002',
      status: 'Open',
      caseType: 'Valuation',
      assignedSurveyorId: '144',
      createdTimeUtc: new Date()
    },
    {
      caseNumber: 'C-1002',
      status: 'Open',
      caseType: 'Valuation',
      assignedSurveyorId: '144',
      createdTimeUtc: new Date()
    },
    {
      caseNumber: 'C-1002',
      status: 'Closed',
      caseType: 'Valuation',
      assignedSurveyorId: '144',
      createdTimeUtc: new Date()
    }
  ];


 public  openCase(row:any) {
    alert("hello case "+ row.caseNumber )
  }

}
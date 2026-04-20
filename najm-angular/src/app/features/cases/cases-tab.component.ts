import { Component, inject, Input, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseItem } from '../../models/domain.models';
import { SharedTableComponent, TableColumn } from '../../ui-system/shared-table.component';
import { CASES_COLUMNS } from './cases.column';
import { StateFacade } from '../../core/state.facade';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [CommonModule, SharedTableComponent],
  template: `
    <div class="p-4 card h-full">
      <div class="text-base font-extrabold mb-3">Cases</div>

      <app-shared-table
        [data]="cases"
        [columns]="columns"
        [loading]="false">
      </app-shared-table>

    </div>

    <ng-template #statusTpl let-row>
  <div class="flex items-center gap-2">
 

    <p
      class="px-2 py-1 rounded-full text-xs"
      ngClass="{{getCaseStatusClasses( row.status)}}">
      {{ getCaseStatusText(row.status)}}
    </p>
  </div>
</ng-template>


  <ng-template #typeTpl let-row>
  <div class="flex items-center gap-2">
 

    <p
      class="px-2 py-1 rounded-full text-xs"
      ngClass="{{getCaseStatusClasses( row.caseType)}}">
      {{ getCaseTypeText(row.caseType)}}
    </p>
  </div>
</ng-template>

  `,
})
export class CasesTabComponent implements OnInit {
  readonly state = inject(StateFacade);
  @Input({ required: true }) cases: CaseItem[] = [];

  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild('typeTpl', { static: true }) typeTpl!: TemplateRef<any>;
  public columns: TableColumn[] = [];



  public ngOnInit(): void {
    this.columns = CASES_COLUMNS(
      this.openCase.bind(this),
      this.statusTpl,
      this.typeTpl
    );
  }

  public getCaseStatusText(status: number): string {
    switch (status) {
      case 1:
        return 'Registered';
      case 2:
        return 'Assigned';
      case 3:
        return 'Arrived';
      case 4:
        return 'Closed';
      case 5:
        return 'Rejected';
      case 6:
        return 'Duplicate';
      default:
        return 'Unknown Status';
    }
  }

  public getCaseTypeText(status: number): string {
    switch (status) {
      case 1:
        return 'Normal';
      case 2:
        return 'RMS';
      default:
        return 'Unknown';
    }
  }
  public getCaseStatusClasses(status: number): string {
    switch (status) {
      case 1:
        return 'bg-grey-100 text-black-700';   // Registered
      case 2:
        return 'bg-green-100 text-green-700';    // Assigned
      case 3:
        return 'bg-blue-100 text-blue-700';// Arrived
      case 4:
        return 'bg-red-100 text-red-700';    // Closed
      case 5:
        return 'bg-purple-100 text-purple-700';      // Rejected
      case 6:
        return 'bg-purple-100 text-purple-700';// Duplicate
      default:
        return 'bg-gray-50 text-gray-500';     // Unknown / default
    }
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


  public openCase(row: any) {
    this.state.latLongCoordinate$.next({ lat: row.latitude, long: row.longitude });
  }

}
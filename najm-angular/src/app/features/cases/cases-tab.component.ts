import { Component, Input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { CaseItem } from '../../models/domain.models';

@Component({
  selector: 'app-cases-tab',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <div class="card tab-card">
      <div class="tab-title">Cases</div>
      <table>
        <thead><tr><th>Case</th><th>Status</th><th>Type</th><th>Surveyor</th><th>Registered</th></tr></thead>
        <tbody>
          <tr *ngFor="let item of cases">
            <td>{{ item.caseNumber }}</td>
            <td><span class="badge">{{ item.status }}</span></td>
            <td>{{ item.caseType }}</td>
            <td>{{ item.assignedSurveyorId || '—' }}</td>
            <td>{{ item.createdTimeUtc | date:'short' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [`.tab-card{padding:16px}.tab-title{font-size:16px;font-weight:800;margin-bottom:12px}table{width:100%;border-collapse:collapse}th,td{padding:10px 8px;border-bottom:1px solid var(--line);text-align:left;font-size:13px}`]
})
export class CasesTabComponent { @Input({ required: true }) cases: CaseItem[] = []; }

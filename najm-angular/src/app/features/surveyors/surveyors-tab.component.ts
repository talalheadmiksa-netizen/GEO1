import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Surveyor } from '../../models/domain.models';

@Component({
  selector: 'app-surveyors-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card tab-card">
      <div class="tab-title">Surveyors</div>
      <table>
        <thead><tr><th>Name</th><th>Status</th><th>Type</th><th>latitude</th><th>longitude</th></tr></thead>
        <tbody>
          <tr *ngFor="let item of surveyors">
            <td>{{ item.name }}</td>
            <td><span class="badge">{{ item.status }}</span></td>
            <td>{{ item.VehicleType }}</td>
             <td>{{ item.latitude }}</td>
              <td>{{ item.longitude }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [`.tab-card{padding:16px}.tab-title{font-size:16px;font-weight:800;margin-bottom:12px}table{width:100%;border-collapse:collapse}th,td{padding:10px 8px;border-bottom:1px solid var(--line);text-align:left;font-size:13px}`]
})
export class SurveyorsTabComponent { @Input({ required: true }) surveyors: Surveyor[] = []; }

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-case-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page">
      <a routerLink="/" class="back">← Back to operations</a>
      <div class="card form-card">
        <h2>Create Case</h2>
        <p class="muted">POC operational form for creating a new case or accident item.</p>
        <div class="grid">
          <label><span>Case Number</span><input [(ngModel)]="model.caseNumber"></label>
          <label><span>Case Type</span><select [(ngModel)]="model.caseType"><option>Normal</option><option>RMS</option></select></label>
          <label><span>Latitude</span><input [(ngModel)]="model.latitude" type="number"></label>
          <label><span>Longitude</span><input [(ngModel)]="model.longitude" type="number"></label>
        </div>
        <button (click)="submit()">Create Case</button>
      </div>
    </div>
  `,
  styles: [`.page{padding:20px}.back{text-decoration:none;color:var(--brand);font-weight:700}.form-card{padding:20px;margin-top:12px;max-width:900px}h2{margin:0 0 8px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}label{display:flex;flex-direction:column;gap:6px}span{font-size:12px;font-weight:700;color:var(--muted)}input,select{height:44px;padding:0 12px;border:1px solid var(--line);border-radius:12px}button{height:44px;border:none;border-radius:12px;background:var(--brand);color:#fff;font-weight:800;cursor:pointer}`]
})
export class CaseManagementPageComponent {
  private readonly api = inject(ApiService);
  model = { caseNumber: '', caseType: 'Normal', latitude: 24.7136, longitude: 46.6753 };

  submit(): void {
    this.api.createCase(this.model).subscribe();
  }
}

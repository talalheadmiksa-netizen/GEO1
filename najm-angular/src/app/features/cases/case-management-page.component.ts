import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CaseItem, CaseTypeEnum, Surveyor } from '../../models/domain.models';
import { MODAL_DATA, MODAL_REF } from '../../ui-system/model/modal.tokens';

@Component({
  selector: 'app-case-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
      <!-- <a routerLink="/" class="back">← Back to operations</a> -->
      <div class="card form-card">
        <!-- <h2>Create Case</h2> -->
        <p class="muted">POC operational form for creating a new case or accident item.</p>
        <div class="grid">
          <label><span>Case Number</span><input [(ngModel)]="model.caseNumber"></label>
          <label><span>Case Type</span><select [(ngModel)]="model.caseType"><option>Normal</option><option>RMS</option></select></label>
          <label><span>Latitude</span><input [(ngModel)]="model.latitude" type="number"></label>
          <label><span>Longitude</span><input [(ngModel)]="model.longitude" type="number"></label>
        </div>
<div class="w-full flex justify-center items-center">
          <button (click)="submit()" >Create Case</button>

</div>
      </div>
  `,
  styles: [`.page{padding:20px}.back{text-decoration:none;color:var(--brand);font-weight:700}.form-card{padding:20px;margin-top:12px;max-width:900px}h2{margin:0 0 8px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}label{display:flex;flex-direction:column;gap:6px}span{font-size:12px;font-weight:700;color:var(--muted)}input,select{height:44px;padding:0 12px;border:1px solid var(--line);border-radius:12px}button{padding:8px 16px;border:none;border-radius:12px;background:var(--brand);color:#fff;font-weight:800;cursor:pointer}`]
})
export class CaseManagementPageComponent {
  private readonly api = inject(ApiService);

  data = inject(MODAL_DATA);
  modalRef = inject(MODAL_REF);

  model: CaseItem = {
    id: 'c1a9f3d2-7b4e-4f9b-9c2a-1a2b3c4d5e6f',
    caseNumber: 'CASE-2026-0001',
    status: 1, // or 'Closed', 'Rejected', 'Arrived'
    caseType: CaseTypeEnum.Normal, // adjust based on your enum
    latitude: 31.9539,
    longitude: 35.9106,
    assignedSurveyorId: 's12345',
    createdTimeUtc: '2026-04-16T08:30:00Z',
    assignmentTimeUtc: '2026-04-16T08:45:00Z',
    registrationTimeUtc: '2026-04-16T08:30:00Z',
    arrivalTimeUtc: null,
    cityId: 0,
    zoneId: 0,
    subzoneId: 0
  };

  submit(): void {
    this.modalRef.close({
      ...this.model
    });
    this.api.createCase(this.model).subscribe({
      next: () => {
        //  this.modalRef.close({
        //       ...this.model
        //     });
      }
    });


  }



}

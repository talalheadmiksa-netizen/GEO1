import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Surveyor, SurveyorTypeEnum } from '../../models/domain.models';
import { MODAL_DATA, MODAL_REF } from '../../ui-system/model/modal.tokens';

@Component({
  selector: 'app-surveyor-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
      <!-- <a routerLink="/" class="back">← Back to operations</a> -->
      <div class="card form-card">
        <p class="muted">POC operational form for creating a surveyor profile.</p>
        <div class="grid">
          <label><span>Name</span><input [(ngModel)]="model.name"></label>
          <label><span>Status</span><select [(ngModel)]="model.status"><option>Active</option><option>OnBreak</option><option>Inactive</option></select></label>
          <label><span>Vehicle Type</span><select [(ngModel)]="model.vehicleType"><option>Car</option><option>Motorcycle</option></select></label>
          <label><span>Latitude</span><input [(ngModel)]="model.latitude" type="number"></label>
          <label><span>Longitude</span><input [(ngModel)]="model.longitude" type="number"></label>
        </div>
        <div class="w-full flex justify-center items-center">
          <button (click)="submit()" >Create Surveyor</button>

</div>
    </div>
  `,
  styles: [`.page{padding:20px}.back{text-decoration:none;color:var(--brand);font-weight:700}.form-card{padding:20px;margin-top:12px;max-width:900px}h2{margin:0 0 8px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}label{display:flex;flex-direction:column;gap:6px}span{font-size:12px;font-weight:700;color:var(--muted)}input,select{height:44px;padding:0 12px;border:1px solid var(--line);border-radius:12px}button{padding:8px 16px;border:none;border-radius:12px;background:var(--brand);color:#fff;font-weight:800;cursor:pointer}`]
})
export class SurveyorManagementPageComponent {

  data = inject(MODAL_DATA);
   modalRef = inject(MODAL_REF);
   
  private readonly api = inject(ApiService);
  model: Surveyor = { name: '', status: 1, VehicleType: SurveyorTypeEnum.Car, latitude: 24.7136, longitude: 46.6753, subzoneId: 0, cityId: 0, zoneId: 0, assignedCaseCount: 5, surveyorId: "" };

  submit(): void {
    this.modalRef.close({
      ...this.model
    });
    this.api.createSurveyor(this.model).subscribe();
  }
}

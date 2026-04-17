import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { BusinessApiService } from '../../core/api/business-api.service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';


@Component({
  selector: 'najm-case-management-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="panel padded">
      <h2>Create Case</h2>
      <form [formGroup]="form" (ngSubmit)="submit()" class="row">
        <input placeholder="Case Number" formControlName="caseNumber" />
        <input placeholder="Case Type" formControlName="caseType" />
        <input type="number" placeholder="Latitude" formControlName="latitude" />
        <input type="number" placeholder="Longitude" formControlName="longitude" />
        <input type="number" placeholder="City Id" formControlName="cityId" />
        <input type="number" placeholder="Zone Id" formControlName="zoneId" />
        <input type="number" placeholder="Subzone Id" formControlName="subzoneId" />
        <button>Create</button>
      </form>
      <small>{{ message }}</small>
    </section>
  `
})
export class CaseManagementPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(BusinessApiService);
  message = '';

  readonly form = this.fb.nonNullable.group({
    caseNumber: ['', Validators.required],
    caseType: ['Normal', Validators.required],
    latitude: [24.7136, Validators.required],
    longitude: [46.6753, Validators.required],
    cityId: [3, Validators.required],
    zoneId: [7, Validators.required],
    subzoneId: [10, Validators.required]
  });

  submit() {
    if (this.form.invalid) return;
    this.api.createCase(this.form.getRawValue()).subscribe(() => this.message = 'Case created successfully.');
  }
}

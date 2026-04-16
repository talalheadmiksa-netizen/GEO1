import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BusinessApiService } from '../../core/api/business-api.service';

@Component({
  selector: 'najm-surveyor-management-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="panel padded">
      <h2>Create Surveyor</h2>
      <form [formGroup]="form" (ngSubmit)="submit()" class="row">
        <input placeholder="Surveyor Id" formControlName="surveyorId" />
        <input placeholder="Name" formControlName="name" />
        <input placeholder="Vehicle Type" formControlName="vehicleType" />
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
export class SurveyorManagementPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(BusinessApiService);
  message = '';

  readonly form = this.fb.nonNullable.group({
    surveyorId: ['', Validators.required],
    name: ['', Validators.required],
    vehicleType: ['Car', Validators.required],
    status: [1, Validators.required],
    latitude: [24.7136, Validators.required],
    longitude: [46.6753, Validators.required],
    cityId: [3, Validators.required],
    zoneId: [7, Validators.required],
    subzoneId: [10, Validators.required]
  });

  submit() {
    if (this.form.invalid) return;
    this.api.createSurveyor(this.form.getRawValue()).subscribe(() => this.message = 'Surveyor created successfully.');
  }
}

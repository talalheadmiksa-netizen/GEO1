import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FiltersModel, GeoFilterLookup } from '../../models/domain.models';

@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="card filters">
      <div class="filter-title">Operational Filters</div>
      <div class="row">
        <label>
          <span>City</span>
          <select [(ngModel)]="model.cityId" (ngModelChange)="cityChanged.emit($event)">
            <option *ngFor="let city of lookups.cities" [ngValue]="city.id">{{ city.name }}</option>
          </select>
        </label>
        <label>
          <span>Zone</span>
          <select [(ngModel)]="model.zoneId" (ngModelChange)="zoneChanged.emit($event)">
            <option value="all">All</option>
            <option *ngFor="let zone of lookups.zones" [value]="zone.id">{{ zone.name }}</option>
          </select>
        </label>
        <label>
          <span>Subzone</span>
          <select [(ngModel)]="model.subzoneId" (ngModelChange)="emitChange()">
            <option value="all">All</option>
            <option *ngFor="let subzone of lookups.subzones" [value]="subzone.id">{{ subzone.name }}</option>
          </select>
        </label>
        <label>
          <span>Case Type</span>
          <select [(ngModel)]="model.caseType" (ngModelChange)="emitChange()">
            <option value="Normal">Normal</option>
            <option value="RMS">RMS</option>
            <option value="All">All</option>
          </select>
        </label>
        <button type="button" class="reset" (click)="reset.emit()">Reset</button>
      </div>
    </section>
  `,
  styles: [`.filters{padding:16px 18px}.filter-title{font-size:14px;font-weight:800;margin-bottom:12px}.row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;align-items:end}label{display:flex;flex-direction:column;gap:6px}span{font-size:12px;font-weight:700;color:var(--muted)}select{height:42px;padding:0 12px;border:1px solid var(--line);border-radius:12px;background:#fff}.reset{height:42px;border:none;border-radius:12px;background:var(--brand);color:#fff;font-weight:700;cursor:pointer}@media(max-width:1024px){.row{grid-template-columns:1fr 1fr}.reset{grid-column:span 2}}`]
})
export class FilterPanelComponent {
  @Input({ required: true }) model!: FiltersModel;
  @Input({ required: true }) lookups!: GeoFilterLookup;
  @Output() readonly changed = new EventEmitter<FiltersModel>();
  @Output() readonly reset = new EventEmitter<void>();
  @Output() cityChanged = new EventEmitter<number>();
 @Output() zoneChanged = new EventEmitter<number>();

  emitChange(): void {
    this.changed.emit({ ...this.model });
  }
}

import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CaseTypeEnum, City, FiltersModel, GeoFilterLookup, LocationOption, Subzone, Zone } from '../../models/domain.models';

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
          <select [(ngModel)]="model.city" (ngModelChange)="cityChanged.emit($event)">
            <option [ngValue]="null" disabled selected>Please select</option>
            <option *ngFor="let city of lookups.cities" [ngValue]="city">{{ city.name }}</option>
          </select>
        </label>
        <label>
          <span>Zone</span>
          <select [(ngModel)]="model.zone" (ngModelChange)="zoneChanged.emit($event)">
            <option [ngValue]="null" disabled selected>Please select</option>
            <option *ngFor="let zone of lookups.zones" [ngValue]="zone">{{ zone.name }}</option>
          </select>
        </label>
        <label>
          <span>Subzone</span>
          <select [(ngModel)]="model.subzone" (ngModelChange)="subZoneChanged.emit($event)">
            <option [ngValue]="null" disabled selected>Please select</option>
            <option *ngFor="let subzone of lookups.subzones" [ngValue]="subzone">{{ subzone.name }}</option>
          </select>
        </label>
        <label>
          <span>Case Type</span>
          <select [(ngModel)]="model.caseType" (ngModelChange)="emitChange()">
             <option [ngValue]="'All'" >All</option>
             <option [ngValue]="null" disabled selected>Please select</option>
             <option *ngFor="let caseType of lookups.casesType" [ngValue]="caseType.id">{{ caseType.name }}</option>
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
  @Output() caseTypeChanged = new EventEmitter<CaseTypeEnum>();
  @Output() cityChanged = new EventEmitter<City>();
  @Output() zoneChanged = new EventEmitter<Zone>();
  @Output() subZoneChanged = new EventEmitter<Subzone>();
  defaultCity: LocationOption = { id: 3, name: 'Riyadh', latitude: 24.7136, longitude: 46.6753 };
  emitChange(): void {
    this.changed.emit({ ...this.model });
  }
}

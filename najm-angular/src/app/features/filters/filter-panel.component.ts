import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CaseTypeEnum, City, FiltersModel, GeoFilterLookup, LocationOption, Subzone, Zone } from '../../models/domain.models';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';

@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent],
  template: `
    <section class="bg-[#F3F3F3] rounded-2xl border border-gray-100 shadow-sm p-5">


      <div class="grid gap-3 items-end" style="grid-template-columns: repeat(4, minmax(0,1fr)) auto">

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">City</span>
          <app-custom-select
            [(ngModel)]="model.city"
            (ngModelChange)="cityChanged.emit($event)"
            [options]="lookups.cities"
            labelKey="name"
            placeholder="Please select">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">Zone</span>
          <app-custom-select
            [(ngModel)]="model.zone"
            (ngModelChange)="zoneChanged.emit($event)"
            [options]="lookups.zones"
            labelKey="name"
            placeholder="All zones">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">Subzone</span>
          <app-custom-select
            [(ngModel)]="model.subzone"
            (ngModelChange)="subZoneChanged.emit($event)"
            [options]="lookups.subzones"
            labelKey="name"
            placeholder="All subzones">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">Case Type</span>
          <app-custom-select
            [(ngModel)]="model.caseType"
            (ngModelChange)="caseTypeChanged.emit($event)"
            [options]="lookups.casesType || []"
            labelKey="name"
            valueKey="id"
            placeholder="All types">
          </app-custom-select>
        </label>

        <!-- Reset button aligned to bottom of the row -->
        <button type="button" (click)="reset.emit()"
          class="h-10 px-5 bg-gray-900 hover:bg-black text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          Reset Filters
        </button>

      </div>
    </section>
  `,
  styles: []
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

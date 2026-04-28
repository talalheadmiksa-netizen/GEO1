import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../../../core/language.service';
import { FiltersModel, GeoFilterLookup, CaseTypeEnum, City, Zone, Subzone, LocationOption } from '../../../../models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';


@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, TranslatePipe],
  template: `
    <section class="bg-[#F3F3F3] rounded-2xl border border-gray-100 shadow-sm p-5">
      <div class="grid gap-3 items-end" style="grid-template-columns: repeat(4, minmax(0,1fr)) auto">

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'cases.city' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.city"
            (ngModelChange)="cityChanged.emit($event)"
            [options]="lookups.cities"
            labelKey="name"
            arabicLabelKey="nameAr"
            [placeholder]="ls.instant('filter.pleaseSelect')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'cases.zone' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.zone"
            (ngModelChange)="zoneChanged.emit($event)"
            [options]="lookups.zones"
            labelKey="name"
            arabicLabelKey="nameAr"
            [placeholder]="ls.instant('filter.allZones')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'cases.subzone' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.subzone"
            (ngModelChange)="subZoneChanged.emit($event)"
            [options]="lookups.subzones"
            labelKey="name"
            arabicLabelKey="nameAr"
            [placeholder]="ls.instant('filter.allSubzones')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">{{ 'cases.caseType' | translate }}</span>
          <app-custom-select
            [(ngModel)]="model.caseType"
            (ngModelChange)="caseTypeChanged.emit($event)"
            [options]="lookups.casesType || []"
            labelKey="name"
            arabicLabelKey="nameAr"
            valueKey="id"
            [placeholder]="ls.instant('filter.allTypes')">
          </app-custom-select>
        </label>

        <button type="button" (click)="reset.emit()"
          class="h-10 px-5 bg-gray-900 hover:bg-black text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          {{ 'filter.reset' | translate }}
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

  readonly ls = inject(LanguageService);
  defaultCity: LocationOption = { id: 3, name: 'Riyadh', latitude: 24.7136, longitude: 46.6753 };

  emitChange(): void {
    this.changed.emit({ ...this.model });
  }
}

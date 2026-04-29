import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../../../core/language.service';
import { FiltersModel, GeoFilterLookup, CaseTypeEnum, City, Zone, Subzone, LocationOption } from '../../../../shared/models/domain.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { CustomSelectComponent } from '../../../../ui-system/custom-select/custom-select.component';


@Component({
  selector: 'app-filter-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, TranslatePipe],
  templateUrl: './filter-panel.component.html'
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

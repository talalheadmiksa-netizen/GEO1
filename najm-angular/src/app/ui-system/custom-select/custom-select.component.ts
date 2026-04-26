import {
  Component, Input, forwardRef, HostListener, ElementRef, inject,
  OnChanges, ViewChild, ElementRef as ElRef
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../core/language.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { Subject, filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const dropdownOpened$ = new Subject<CustomSelectComponent>();

@Component({
  selector: 'app-custom-select',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => CustomSelectComponent),
    multi: true
  }],
  template: `
    <div class="relative w-full">

      <!-- Trigger -->
      <button
        type="button"
        (click)="toggle()"
        class="w-full h-10 ps-3.5 pe-9 border rounded-xl bg-white text-sm text-start
               flex items-center outline-none transition-all duration-200 active:scale-[.99]"
        [ngClass]="triggerBorderClass">

        <span class="truncate flex-1"
              [class.text-gray-400]="!selectedLabel"
              [class.text-gray-700]="!!selectedLabel">
          {{ selectedLabel || placeholder }}
        </span>

        <img src="assets/icons/chevron-down.svg"
             class="absolute end-2.5 top-1/2 -translate-y-1/2 w-4 h-4 shrink-0
                    transition-transform duration-200 pointer-events-none"
             [class.rotate-180]="isOpen"
             alt="" />
      </button>

      <!-- Dropdown panel -->
      <div *ngIf="isOpen"
           class="absolute top-full start-0 end-0 mt-1.5 bg-white border border-gray-100
                  rounded-xl shadow-xl z-50 overflow-hidden">

        <!-- Search input -->
        <div class="px-3 pt-2.5 pb-2 border-b border-gray-50">
          <div class="flex items-center gap-2 px-2.5 py-1.5 bg-gray-50 rounded-lg
                      ring-1 ring-transparent focus-within:ring-emerald-400 focus-within:bg-white
                      transition-all duration-150">
            <img src="assets/icons/search.svg" class="w-3.5 h-3.5 shrink-0" alt="" />
            <input
              #searchInput
              type="text"
              [(ngModel)]="searchQuery"
              [placeholder]="'common.search' | translate"
              class="w-full bg-transparent text-xs text-gray-700 placeholder-gray-400
                     outline-none min-w-0">
            <button *ngIf="searchQuery" type="button" (click)="searchQuery = ''"
                    class="text-gray-400 hover:text-gray-600 transition-colors shrink-0 text-xs leading-none">
              ✕
            </button>
          </div>
        </div>

        <!-- Options list -->
        <div class="max-h-48 overflow-y-auto py-1">

          <!-- No options loaded -->
          <div *ngIf="options.length === 0"
               class="flex flex-col items-center justify-center py-6 gap-2">
            <svg class="w-7 h-7 text-gray-200" fill="none" stroke="currentColor"
                 viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round"
                d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776"/>
            </svg>
            <span class="text-xs text-gray-400">{{ 'common.noOptions' | translate }}</span>
          </div>

          <!-- No search results -->
          <div *ngIf="options.length > 0 && filteredOptions.length === 0"
               class="flex flex-col items-center justify-center py-6 gap-2">
            <svg class="w-7 h-7 text-gray-200" fill="none" stroke="currentColor"
                 viewBox="0 0 24 24" stroke-width="1.5">
              <circle cx="11" cy="11" r="8"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-4.35-4.35"/>
            </svg>
            <span class="text-xs text-gray-400">{{ 'common.noResults' | translate }} "{{ searchQuery }}"</span>
          </div>

          <!-- Option rows -->
          <button
            *ngFor="let opt of filteredOptions"
            type="button"
            (click)="selectOption(opt)"
            class="w-full px-4 py-2.5 text-sm text-start flex items-center gap-2.5
                   transition-colors duration-150"
            [ngClass]="isSelected(opt)
              ? 'bg-emerald-50 text-emerald-700 font-semibold'
              : 'text-gray-700 hover:bg-gray-50'">

            <span class="w-1.5 h-1.5 rounded-full shrink-0 transition-all duration-150"
                  [ngClass]="isSelected(opt) ? 'bg-emerald-500' : 'bg-transparent'">
            </span>

            <!-- Highlighted label -->
            <span class="flex-1" [innerHTML]="highlight(getLabel(opt))"></span>

            <img *ngIf="isSelected(opt)"
                 src="assets/icons/check.svg"
                 class="w-3.5 h-3.5 ms-auto shrink-0"
                 alt="" />
          </button>

        </div>
      </div>

    </div>
  `
})
export class CustomSelectComponent implements ControlValueAccessor, OnChanges {
  @Input() options: any[] = [];
  @Input() labelKey = 'name';
  @Input() arabicLabelKey = '';
  @Input() valueKey?: string;
  @Input() placeholder = 'Please select';
  @Input() invalid = false;

  private readonly ls = inject(LanguageService);

  constructor() {
    dropdownOpened$.pipe(
      filter(comp => comp !== this),
      takeUntilDestroyed(),
    ).subscribe(() => this.close());
  }

  get triggerBorderClass(): string {
    if (this.isOpen) {
      return this.invalid
        ? 'border-red-400 ring-2 ring-red-100'
        : 'border-emerald-400 ring-2 ring-emerald-50';
    }
    return this.invalid
      ? 'border-red-300 hover:border-red-400'
      : 'border-gray-200 hover:border-gray-300';
  }

  @ViewChild('searchInput') searchInputRef?: ElRef<HTMLInputElement>;

  isOpen = false;
  searchQuery = '';
  value: any = null;

  private onChange: (v: any) => void = () => {};
  private onTouched: () => void = () => {};
  private el = inject(ElementRef);

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: HTMLElement): void {
    if (!this.el.nativeElement.contains(target)) {
      this.close();
    }
  }

  ngOnChanges(): void {}

  toggle(): void {
    this.isOpen ? this.close() : this.open();
  }

  open(): void {
    dropdownOpened$.next(this);
    this.searchQuery = '';
    this.isOpen = true;
    setTimeout(() => this.searchInputRef?.nativeElement.focus(), 50);
  }

  close(): void {
    this.isOpen = false;
    this.searchQuery = '';
  }

  get filteredOptions(): any[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.options;
    return this.options.filter(o =>
      this.getLabel(o).toLowerCase().includes(q)
    );
  }

  highlight(label: string): string {
    const q = this.searchQuery.trim();
    if (!q) return label;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return label.replace(
      new RegExp(`(${escaped})`, 'gi'),
      '<mark class="bg-emerald-100 text-emerald-800 rounded px-0.5 not-italic">$1</mark>'
    );
  }

  selectOption(opt: any): void {
    const val = this.valueKey ? opt[this.valueKey] : opt;
    this.value = val;
    this.onChange(val);
    this.onTouched();
    this.close();
  }

  getLabel(opt: any): string {
    if (this.arabicLabelKey && this.ls.isRtl) {
      return opt?.[this.arabicLabelKey] ?? opt?.[this.labelKey] ?? String(opt);
    }
    return opt?.[this.labelKey] ?? String(opt);
  }

  private resolveLabel(opt: any): string {
    if (this.arabicLabelKey && this.ls.isRtl) {
      return opt?.[this.arabicLabelKey] ?? opt?.[this.labelKey] ?? String(opt);
    }
    return opt?.[this.labelKey] ?? String(opt);
  }

  get selectedLabel(): string {
    if (this.value === null || this.value === undefined) return '';
    if (this.valueKey) {
      const opt = this.options.find(o => o[this.valueKey!] === this.value);
      return opt ? this.resolveLabel(opt) : '';
    }
    return this.resolveLabel(this.value);
  }

  isSelected(opt: any): boolean {
    if (this.value === null || this.value === undefined) return false;
    if (this.valueKey) return opt[this.valueKey] === this.value;
    return opt === this.value;
  }

  writeValue(value: any): void { this.value = value; }
  registerOnChange(fn: any): void { this.onChange = fn; }
  registerOnTouched(fn: any): void { this.onTouched = fn; }
}

import { Component, EventEmitter, inject, Output } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { CommonModule } from '@angular/common';
import { LanguageService } from '../../../core/language.service';

@Component({
  selector: 'app-search-input',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full">
      <div class="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus-within:bg-white focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-50 transition-all duration-200">

        <!-- Icon -->
        <svg class="w-4 h-4 text-gray-400" viewBox="0 0 24 24">
          <path fill="currentColor"
            d="M10 2a8 8 0 105.293 14.293l4.707 4.707 1.414-1.414-4.707-4.707A8 8 0 0010 2z"/>
        </svg>

        <!-- Input -->
        <input
          type="text"
          [placeholder]="ls.instant('common.search')"
          [value]="value"
          (input)="onInput($event)"
          class="w-full outline-none text-sm text-gray-700 placeholder-gray-400 bg-transparent"
        />

        <!-- Clear button -->
        <button
          *ngIf="value"
          (click)="clear()"
          class="text-gray-400 hover:text-gray-600 text-sm"
        >
          ✕
        </button>

      </div>
    </div>
  `
})
export class SearchInputComponent {

  @Output() search = new EventEmitter<string>();

  value = '';

  private searchSubject = new Subject<string>();
  public ls:LanguageService = inject(LanguageService)

  constructor() {
    this.searchSubject.pipe(
      debounceTime(300)
    ).subscribe(value => {
      this.search.emit(value);
    });
  }

  onInput(event: Event): void {
    this.value = (event.target as HTMLInputElement).value;
    this.searchSubject.next(this.value);
  }

  clear(): void {
    this.value = '';
    this.searchSubject.next('');
  }
}
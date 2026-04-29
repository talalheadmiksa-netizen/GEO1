import { Component, EventEmitter, inject, Output } from '@angular/core';
import { Subject, debounceTime } from 'rxjs';
import { CommonModule } from '@angular/common';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-search-input',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './search-input.component.html',
})
export class SearchInputComponent {
  @Output() searchChange = new EventEmitter<string>();

  value = '';

  private readonly searchSubject = new Subject<string>();
  readonly ls = inject(LanguageService);

  constructor() {
    this.searchSubject.pipe(debounceTime(300)).subscribe((value) => {
      this.searchChange.emit(value);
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

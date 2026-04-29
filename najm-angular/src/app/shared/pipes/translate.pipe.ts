import { ChangeDetectorRef, inject, Pipe, PipeTransform } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { skip } from 'rxjs';
import { LanguageService } from '../../core/services/language.service';

@Pipe({ name: 'translate', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly ls  = inject(LanguageService);
  private readonly cdr = inject(ChangeDetectorRef);

  private lastTranslations: Record<string, unknown> | null = null;
  private cache = new Map<string, string>();

  constructor() {
    this.ls.translations$.pipe(
      skip(1),
      takeUntilDestroyed()
    ).subscribe(() => {
      this.cache.clear();
      this.cdr.markForCheck();
    });
  }

  transform(key: string): string {
    const t = this.ls.translations$.value;
    if (t !== this.lastTranslations) {
      this.lastTranslations = t;
      this.cache.clear();
    }
    if (!this.cache.has(key)) {
      this.cache.set(key, this.ls.instant(key));
    }
    return this.cache.get(key)!;
  }
}

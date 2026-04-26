import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from '../../core/language.service';

@Pipe({ name: 'translate', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly ls = inject(LanguageService);
  private lastTranslations: Record<string, any> | null = null;
  private cache = new Map<string, string>();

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

import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'utcToLocalDate',
  standalone: true
})
export class UtcToLocalDatePipe implements PipeTransform {

    transform(value: string | Date): string {
    if (!value) return '';

    const date = new Date(
      typeof value === 'string' && !value.endsWith('Z')
        ? value + 'Z'
        : value
    );

    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    };

    return date.toLocaleString('en-GB', options)
      .replace(',', ''); 
  }

}

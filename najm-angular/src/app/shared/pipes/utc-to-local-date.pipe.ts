import { Pipe, PipeTransform } from '@angular/core';

type DateFormatType = 'date' | 'time' | 'datetime';

@Pipe({
  name: 'utcToLocalDate',
  standalone: true
})
export class UtcToLocalDatePipe implements PipeTransform {

  transform(value: string | Date, type: DateFormatType = 'datetime'): string {
    if (!value) return '';

    const date = new Date(
      typeof value === 'string' && !value.endsWith('Z')
        ? value + 'Z'
        : value
    );

    const optionsMap: Record<DateFormatType, Intl.DateTimeFormatOptions> = {
      time: {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      },
      date: {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      },
      datetime: {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }
    };

    return new Intl.DateTimeFormat('en-GB', {
      ...optionsMap[type]
    })
      .format(date)
      .replace(',', '');
  }
}
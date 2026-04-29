import { CommonModule, DatePipe } from "@angular/common";
import { Component, Input, TemplateRef, inject } from "@angular/core";
import { NgxSkeletonLoaderModule } from "ngx-skeleton-loader";
import { TranslatePipe, HighlightTextPipe } from "../../shared";
;

export interface TableColumn<T = any> {
  key: string;
  label: string;
  type?: "text" | "date" | "custom";
  width?: string;
  render?: (row: T) => string;
  template?: TemplateRef<any>;
  clickable?: boolean;
  onClick?: (row: T) => void;
  sortable?: boolean;
  sortType?: 'string' | 'number' | 'date';
}

@Component({
  selector: "app-shared-table",
  standalone: true,
  imports: [CommonModule, NgxSkeletonLoaderModule, TranslatePipe, HighlightTextPipe],
  providers: [DatePipe],
  templateUrl: './shared-table.component.html',
})
export class SharedTableComponent {
  private readonly datePipe = inject(DatePipe);
  private _data: any[] = [];

  @Input()
  set data(value: any[]) { this._data = value ?? []; }
  get data(): any[] { return this._data; }

  @Input() columns: TableColumn<any>[] = [];
  @Input() loading = false;
  @Input() skeletonCount = 6;
  @Input() actionsTemplate?: TemplateRef<any>;
  @Input() highlightQuery = '';

  sortKey: string | null = null;
  sortDirection: 'asc' | 'desc' = 'asc';

  get skeletonRows(): number[] {
    return Array(this.skeletonCount).fill(0);
  }

  get sortedData(): any[] {
    return this.sortData(this._data);
  }

  onSort(col: TableColumn): void {
    if (this.sortKey === col.key) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = col.key;
      this.sortDirection = 'asc';
    }
  }

  private sortData(data: any[]): any[] {
    if (!this.sortKey) return data;

    const column = this.columns.find(c => c.key === this.sortKey);
    if (!column) return data;

    return [...data].sort((a, b) => {
      const valueA = a[this.sortKey!];
      const valueB = b[this.sortKey!];

      if (column.sortType === 'number') {
        return this.sortDirection === 'asc' ? valueA - valueB : valueB - valueA;
      }

      if (column.sortType === 'date') {
        return this.sortDirection === 'asc'
          ? new Date(valueA).getTime() - new Date(valueB).getTime()
          : new Date(valueB).getTime() - new Date(valueA).getTime();
      }

      return this.sortDirection === 'asc'
        ? String(valueA ?? '').localeCompare(String(valueB ?? ''))
        : String(valueB ?? '').localeCompare(String(valueA ?? ''));
    });
  }

  cellText(row: any, col: TableColumn<any>): string {
    const value = col.render ? col.render(row) : row?.[col.key];
    return String(value ?? '');
  }

  dateText(value: unknown): string {
    if (!value) return '';
    return this.datePipe.transform(value as any, 'dd MMM yyyy HH:mm') ?? '';
  }

  readonly cellSkeletonTheme   = { height: '14px', borderRadius: '4px', marginBottom: '0' };
  readonly actionSkeletonTheme = { height: '14px', width: '56px', borderRadius: '4px', marginBottom: '0' };
}

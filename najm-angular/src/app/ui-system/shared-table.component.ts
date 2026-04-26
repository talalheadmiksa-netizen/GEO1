import { CommonModule } from "@angular/common";
import { Component, Input, TemplateRef } from "@angular/core";
import { NgxSkeletonLoaderModule } from "ngx-skeleton-loader";
import { TranslatePipe } from "../shared/pipes/translate.pipe";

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
  imports: [CommonModule, NgxSkeletonLoaderModule, TranslatePipe],
  template: `
    <div class="w-full overflow-auto rounded-xl border border-gray-100 shadow-sm bg-white">
      <table class="w-full border-collapse text-sm">
        <thead class="sticky top-0 bg-[#33835C0D] z-10">
          <tr>
            <th
              *ngFor="let col of columns"
              [style.width]="col.width"
              class="text-start px-4 py-3 font-semibold text-black whitespace-nowrap"
              [ngClass]="col.sortable ? 'cursor-pointer select-none hover:bg-emerald-50 transition-colors' : ''"
              (click)="col.sortable && onSort(col)"
            >
              <div class="flex items-center gap-1.5">
                {{ col.label | translate }}

                <ng-container *ngIf="col.sortable">

                  <!-- Active sort: up arrow -->
                  <svg
                    *ngIf="sortKey === col.key && sortDirection === 'asc'"
                    class="w-3.5 h-3.5 text-emerald-600 shrink-0"
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"/>
                  </svg>

                  <!-- Active sort: down arrow -->
                  <svg
                    *ngIf="sortKey === col.key && sortDirection === 'desc'"
                    class="w-3.5 h-3.5 text-emerald-600 shrink-0"
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
                  </svg>

                  <!-- Inactive: neutral double arrow -->
                  <svg
                    *ngIf="sortKey !== col.key"
                    class="w-3.5 h-3.5 text-gray-300 shrink-0"
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M8 9l4-4 4 4M16 15l-4 4-4-4"/>
                  </svg>

                </ng-container>
              </div>
            </th>

            <th *ngIf="actionsTemplate" class="px-4 py-3 text-black font-semibold">
              {{ 'common.actions' | translate }}
            </th>
          </tr>
        </thead>

        <tbody>
          <!-- Skeleton rows -->
          <ng-container *ngIf="loading">
            <tr *ngFor="let i of skeletonRows" class="border-b border-[#0000001A]">
              <td *ngFor="let col of columns" class="px-4 py-3">
                <ngx-skeleton-loader count="1" appearance="line" [theme]="cellSkeletonTheme"></ngx-skeleton-loader>
              </td>
              <td *ngIf="actionsTemplate" class="px-4 py-3">
                <ngx-skeleton-loader count="1" appearance="line" [theme]="actionSkeletonTheme"></ngx-skeleton-loader>
              </td>
            </tr>
          </ng-container>

          <!-- Empty -->
          <tr *ngIf="!loading && sortedData.length === 0">
            <td [attr.colspan]="columns.length + 1" class="py-10 text-center text-gray-400">
              {{ 'common.noData' | translate }}
            </td>
          </tr>

          <!-- Rows -->
          <ng-container *ngIf="!loading">
            <tr
              *ngFor="let row of sortedData"
              class="border-b border-[#0000001A] hover:bg-gray-50 transition"
            >
              <td
                *ngFor="let col of columns"
                class="px-4 py-3 text-gray-700 whitespace-nowrap"
              >
                <div
                  class="inline-block w-full"
                  [ngClass]="{ 'cursor-pointer text-[#33835C] hover:underline': col.clickable }"
                  (click)="col.clickable ? col.onClick?.(row) : null"
                >
                  <ng-container [ngSwitch]="col.type">

                    <!-- CUSTOM -->
                    <ng-container *ngSwitchCase="'custom'">
                      <ng-container
                        *ngIf="col.template"
                        [ngTemplateOutlet]="col.template"
                        [ngTemplateOutletContext]="{ $implicit: row }">
                      </ng-container>
                    </ng-container>

                    <!-- TEXT -->
                    <span *ngSwitchCase="'text'">
                      {{ col.render ? col.render(row) : row[col.key] }}
                    </span>

                    <!-- DATE -->
                    <span *ngSwitchCase="'date'" class="text-gray-500">
                      {{ row[col.key] | date:'dd MMM yyyy HH:mm' }}
                    </span>

                    <!-- DEFAULT -->
                    <span *ngSwitchDefault>
                      {{ row[col.key] }}
                    </span>

                  </ng-container>
                </div>
              </td>

              <!-- Actions -->
              <td *ngIf="actionsTemplate" class="px-4 py-3">
                <ng-container
                  [ngTemplateOutlet]="actionsTemplate"
                  [ngTemplateOutletContext]="{ $implicit: row }">
                </ng-container>
              </td>
            </tr>
          </ng-container>
        </tbody>
      </table>
    </div>
  `,
})
export class SharedTableComponent {
  private _data: any[] = [];

  @Input()
  set data(value: any[]) { this._data = value ?? []; }
  get data(): any[] { return this._data; }

  @Input() columns: TableColumn<any>[] = [];
  @Input() loading = false;
  @Input() skeletonCount = 6;
  @Input() actionsTemplate?: TemplateRef<any>;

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

  readonly cellSkeletonTheme = { height: '14px', borderRadius: '4px', marginBottom: '0' };
  readonly actionSkeletonTheme = { height: '14px', width: '56px', borderRadius: '4px', marginBottom: '0' };
}

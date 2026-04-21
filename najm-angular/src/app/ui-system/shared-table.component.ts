import { CommonModule } from "@angular/common";
import { Component, Input, TemplateRef } from "@angular/core";

export interface TableColumn<T = any> {
  key: string;
  label: string;
  type?: "text" | "date" | "custom";
  width?: string;
  render?: (row: T) => string;
  template?: TemplateRef<any>;
   clickable?: boolean;
  onClick?: (row: T) => void;
}

@Component({
  selector: "app-shared-table",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full overflow-x-auto rounded-2xl border border-gray-100 shadow-sm bg-white">
      <table class="w-full border-collapse text-sm">

        <!-- Header -->
        <thead class="sticky top-0 z-10">
          <tr class="bg-[#33835C0D] border-b border-gray-100">
            <th *ngFor="let col of columns"
                [style.width]="col.width"
                class="text-left px-5 py-3.5 text-sm font-semibold text-black
                       uppercase tracking-wider whitespace-nowrap select-none">
              {{ col.label }}
            </th>
            <th *ngIf="actionsTemplate"
                class="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">
              Actions
            </th>
          </tr>
        </thead>

        <!-- Body -->
        <tbody class="divide-y divide-gray-50">

          <!-- Loading state -->
          <tr *ngIf="loading">
            <td [attr.colspan]="columns.length + 1"
                class="py-14 text-center text-gray-400 text-sm">
              <div class="flex items-center justify-center gap-2">
                <svg class="w-4 h-4 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                  <path class="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Loading...
              </div>
            </td>
          </tr>

          <!-- Empty state -->
          <tr *ngIf="!loading && data.length === 0">
            <td [attr.colspan]="columns.length + 1"
                class="py-14 text-center text-gray-400 text-sm">
              <div class="flex flex-col items-center gap-2">
                <svg class="w-8 h-8 text-gray-200" fill="none" stroke="currentColor"
                     viewBox="0 0 24 24" stroke-width="1.5">
                  <path stroke-linecap="round" stroke-linejoin="round"
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/>
                </svg>
                No data available
              </div>
            </td>
          </tr>

          <!-- Data rows -->
          <tr *ngFor="let row of data"
              class="hover:bg-gray-50/60 transition-colors duration-150">

            <td *ngFor="let col of columns"
                class="px-5 py-3.5 text-gray-700 whitespace-nowrap text-sm">
              <div
                class="inline-block w-full"
                [ngClass]="{ 'cursor-pointer text-[#33835C] hover:underline font-medium': col.clickable }"
                (click)="col.clickable ? col.onClick?.(row) : null">

                <ng-container [ngSwitch]="col.type">

                  <ng-container *ngSwitchCase="'custom'">
                    <ng-container
                      *ngIf="col.template"
                      [ngTemplateOutlet]="col.template"
                      [ngTemplateOutletContext]="{ $implicit: row }">
                    </ng-container>
                  </ng-container>

                  <span *ngSwitchCase="'text'">
                    {{ col.render ? col.render(row) : row[col.key] }}
                  </span>

                  <span *ngSwitchCase="'date'" class="text-gray-500">
                    {{ row[col.key] | date:'mediumDate' }}
                  </span>

                  <span *ngSwitchDefault>{{ row[col.key] }}</span>

                </ng-container>
              </div>
            </td>

            <td *ngIf="actionsTemplate" class="px-5 py-3.5 text-right">
              <ng-container
                [ngTemplateOutlet]="actionsTemplate"
                [ngTemplateOutletContext]="{ $implicit: row }">
              </ng-container>
            </td>

          </tr>
        </tbody>
      </table>
    </div>
  `,
})
export class SharedTableComponent {
  @Input() data: any[] = [];
  @Input() columns: TableColumn<any>[] = [];
  @Input() loading = false;
  @Input() actionsTemplate?: TemplateRef<any>;
  
}

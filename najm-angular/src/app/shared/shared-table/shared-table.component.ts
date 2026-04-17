import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, TemplateRef } from "@angular/core";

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
    <div
      class="w-full overflow-auto rounded-xl border border-gray-100 shadow-sm bg-white"
    >
      <table class="w-full border-collapse text-sm">
        <thead class="sticky top-0 bg-gray-50 z-10">
          <tr>
            <th
              *ngFor="let col of columns"
              [style.width]="col.width"
              class="text-left px-4 py-3 font-semibold text-gray-600 whitespace-nowrap"
            >
              {{ col.label }}
            </th>

            <th
              *ngIf="actionsTemplate"
              class="px-4 py-3 text-gray-600 font-semibold"
            >
              Actions
            </th>
          </tr>
        </thead>

        <tbody>
          <!-- Loading -->
          <tr *ngIf="loading">
            <td
              [attr.colspan]="columns.length + 1"
              class="py-10 text-center text-gray-400"
            >
              Loading...
            </td>
          </tr>

          <!-- Empty -->
          <tr *ngIf="!loading && data.length === 0">
            <td
              [attr.colspan]="columns.length + 1"
              class="py-10 text-center text-gray-400"
            >
              No data available
            </td>
          </tr>

          <!-- Rows -->
          <tr
            *ngFor="let row of data"
            class="border-b border-gray-100 hover:bg-gray-50 transition"
          >
            <td
              *ngFor="let col of columns"
              class="px-4 py-3 text-gray-700 whitespace-nowrap"
            >
           <div
  class="inline-block w-full"
  [ngClass]="{
    'cursor-pointer text-blue-600 hover:underline': col.clickable
  }"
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
      {{ row[col.key] | date:'mediumDate' }}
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
                [ngTemplateOutletContext]="{ $implicit: row }"
              >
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

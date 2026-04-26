import { Component, EventEmitter, Input, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserItem } from '../../features/users/models/user.models';
import { SharedTableComponent, TableColumn } from '../../ui-system/shared-table.component';
import { SearchInputComponent } from '../../ui-system/search-input/search-input/search-input.component';
import { PagenationComponent } from '../../ui-system/pagenation/pagenation.component';
import { ExportService } from '../../core/export.service';
import { USERS_NAVIGATION_COLUMNS } from './users-navigation.columns';

@Component({
  selector: 'app-users-navigation-tab',
  standalone: true,
  imports: [CommonModule, SharedTableComponent, SearchInputComponent, PagenationComponent],
  template: `
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full">

      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-bold text-gray-800">Users List</h3>
          <span *ngIf="!loading" class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
            {{ totalCount }}
          </span>
          <span *ngIf="loading" class="w-8 h-5 bg-gray-200 animate-pulse rounded-full inline-block"></span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="create.emit()"
            class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold
                   text-white bg-emerald-500 border border-emerald-500 rounded-xl
                   hover:bg-emerald-600 transition shadow-sm">
            <img src="assets/icons/plus-white.svg" class="w-4 h-4" alt="" />
            Add User
          </button>

          <button
            type="button"
            (click)="exportCsv()"
            class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
                   text-emerald-600 bg-white border border-emerald-200 rounded-xl
                   hover:bg-emerald-50 hover:border-emerald-300 transition shadow-sm">
            <img src="assets/icons/download.svg" class="w-4 h-4" alt="" />
            CSV
          </button>

          <button
            type="button"
            (click)="exportExcel()"
            class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
                   text-emerald-600 bg-white border border-emerald-200 rounded-xl
                   hover:bg-emerald-50 hover:border-emerald-300 transition shadow-sm">
            <img src="assets/icons/download.svg" class="w-4 h-4" alt="" />
            Excel
          </button>

          <button
            type="button"
            (click)="exportPdf()"
            class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium
                   text-emerald-600 bg-white border border-emerald-200 rounded-xl
                   hover:bg-emerald-50 hover:border-emerald-300 transition shadow-sm">
            <img src="assets/icons/download.svg" class="w-4 h-4" alt="" />
            PDF
          </button>

          <div class="w-52">
            <app-search-input (search)="emitSearch.emit($event)"></app-search-input>
          </div>
        </div>
      </div>

      <div class="flex-1 overflow-auto p-2 scrollbar-thin scrollbar-thumb-[#22c55e] scrollbar-track-transparent">
        <app-shared-table
          [data]="users"
          [columns]="columns"
          [loading]="loading">
        </app-shared-table>
      </div>

      <div class="px-5 pb-3">
        <app-pagenation
          [currentPage]="currentPage"
          [totalPages]="totalPages"
          [totalCount]="totalCount"
          [pageSize]="pageSize"
          (pageChange)="pageChange.emit($event)"
          (pageSizeChange)="pageSizeChange.emit($event)">
        </app-pagenation>
      </div>
    </div>

    <ng-template #roleTpl let-row>
      <span class="px-2 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
        {{ getRoleText(row) }}
      </span>
    </ng-template>

    <ng-template #statusTpl let-row>
      <span
        class="px-2 py-1 rounded-full text-xs font-semibold"
        [ngClass]="row.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'">
        {{ row.isActive ? 'Active' : 'Inactive' }}
      </span>
    </ng-template>

    <ng-template #actionsTpl let-row>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="hover:opacity-75 transition-opacity"
          (click)="edit.emit(row)"
          title="Edit">
          <img src="assets/icons/edit.svg" class="w-5 h-5" alt="Edit" />
        </button>

        <button
          type="button"
          class="hover:opacity-75 transition-opacity"
          (click)="toggleActive.emit(row)"
          [title]="row.isActive ? 'Deactivate' : 'Activate'">
          <img [src]="row.isActive ? 'assets/icons/x-circle-red.svg' : 'assets/icons/check-circle-green.svg'" class="w-5 h-5" alt="Status" />
        </button>
      </div>
    </ng-template>
  `
})
export class UsersNavigationTabComponent implements OnInit {
  constructor(private readonly exportService: ExportService) {}

  @Input() users: UserItem[] = [];
  @Input() loading = false;
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Input() totalCount = 0;
  @Input() pageSize = 10;

  @Output() create = new EventEmitter<void>();
  @Output() edit = new EventEmitter<UserItem>();
  @Output() toggleActive = new EventEmitter<UserItem>();
  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();

  @ViewChild('roleTpl', { static: true }) roleTpl!: TemplateRef<any>;
  @ViewChild('statusTpl', { static: true }) statusTpl!: TemplateRef<any>;
  @ViewChild('actionsTpl', { static: true }) actionsTpl!: TemplateRef<any>;

  columns: TableColumn<UserItem>[] = [];

  ngOnInit(): void {
    this.columns = USERS_NAVIGATION_COLUMNS(this.roleTpl, this.statusTpl, this.actionsTpl);
  }

  getRoleText(user: UserItem): string {
    return user.roles?.[0] || '—';
  }

  private exportRows(): Record<string, string>[] {
    return this.users.map(user => ({
      'Full Name': user.fullName || '—',
      'Email': user.email || '—',
      'Username': user.userName || '—',
      'Role': this.getRoleText(user),
      'Status': user.isActive ? 'Active' : 'Inactive'
    }));
  }

  exportCsv(): void {
    const rows = this.exportRows();
    if (!rows.length) return;
    this.exportService.exportToCsv(rows, 'Users-List');
  }

  exportExcel(): void {
    const rows = this.exportRows();
    if (!rows.length) return;
    this.exportService.exportToExcel(rows, 'Users-List');
  }

  exportPdf(): void {
    const rows = this.exportRows();
    if (!rows.length) return;
    this.exportService.exportToPdf(rows, 'Users-List', 'Users List');
  }
}

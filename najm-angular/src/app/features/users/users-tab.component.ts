import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserItem } from './models/user.models';

@Component({
  selector: 'app-users-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-full bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
      <div class="p-4 border-b border-gray-100 flex items-center justify-between gap-3">
        <div>
          <h2 class="text-sm font-bold text-gray-900">Users List</h2>
          <p class="text-xs text-gray-400">{{ totalCount }} total records</p>
        </div>

        <div class="flex items-center gap-2">
          <input
            [(ngModel)]="search"
            (keyup.enter)="emitSearch.emit(search)"
            type="text"
            placeholder="Search..."
            class="h-10 w-64 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />

          <button
            type="button"
            class="h-10 px-4 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200"
            (click)="emitSearch.emit(search)">
            Search
          </button>

          <button
            type="button"
            class="h-10 px-4 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-semibold hover:bg-gray-50"
            (click)="refresh.emit()">
            Refresh
          </button>
        </div>
      </div>

      <div class="flex-1 overflow-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-gray-50 sticky top-0 z-10">
            <tr class="text-left text-xs font-semibold text-gray-500">
              <th class="px-4 py-3">Full Name</th>
              <th class="px-4 py-3">Email</th>
              <th class="px-4 py-3">Username</th>
              <th class="px-4 py-3">Role</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            <tr *ngIf="loading">
              <td colspan="6" class="px-4 py-10 text-center text-gray-400">
                Loading...
              </td>
            </tr>

            <tr *ngIf="!loading && users.length === 0">
              <td colspan="6" class="px-4 py-10 text-center text-gray-400">
                No records found
              </td>
            </tr>

            <tr
              *ngFor="let user of users"
              class="border-t border-gray-50 hover:bg-gray-50">
              <td class="px-4 py-3 font-semibold text-gray-900">
                {{ user.fullName || '-' }}
              </td>

              <td class="px-4 py-3 text-gray-600">
                {{ user.email || '-' }}
              </td>

              <td class="px-4 py-3 text-gray-600">
                {{ user.userName || '-' }}
              </td>

              <td class="px-4 py-3">
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                  {{ user.roles[0] || '-' }}
                </span>
              </td>

              <td class="px-4 py-3">
                <span
                  class="px-2.5 py-1 rounded-full text-xs font-semibold"
                  [ngClass]="user.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'">
                  {{ user.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>

              <td class="px-4 py-3">
                <div class="flex justify-end gap-2">
                  <button
                    type="button"
                    class="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-semibold hover:bg-gray-200"
                    (click)="edit.emit(user)">
                    Edit
                  </button>

                  <button
                    type="button"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold"
                    [ngClass]="user.isActive ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'"
                    (click)="toggleActive.emit(user)">
                    {{ user.isActive ? 'Deactivate' : 'Activate' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="p-4 border-t border-gray-100 flex items-center justify-between">
        <div class="flex items-center gap-2 text-xs text-gray-500">
          <span>Rows per page</span>
          <select
            [ngModel]="pageSize"
            (ngModelChange)="pageSizeChange.emit($event)"
            class="h-8 rounded-lg border border-gray-200 px-2">
            <option [ngValue]="10">10</option>
            <option [ngValue]="25">25</option>
            <option [ngValue]="50">50</option>
          </select>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg bg-gray-100 text-sm disabled:opacity-50"
            [disabled]="currentPage <= 1"
            (click)="pageChange.emit(currentPage - 1)">
            Prev
          </button>

          <span class="text-sm text-gray-600">
            Page {{ currentPage }} / {{ totalPages }}
          </span>

          <button
            type="button"
            class="px-3 py-1.5 rounded-lg bg-gray-100 text-sm disabled:opacity-50"
            [disabled]="currentPage >= totalPages"
            (click)="pageChange.emit(currentPage + 1)">
            Next
          </button>
        </div>
      </div>
    </div>
  `
})
export class UsersTabComponent {
  @Input() users: UserItem[] = [];
  @Input() loading = false;
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Input() totalCount = 0;
  @Input() pageSize = 10;

  @Output() edit = new EventEmitter<UserItem>();
  @Output() toggleActive = new EventEmitter<UserItem>();
  @Output() emitSearch = new EventEmitter<string>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() refresh = new EventEmitter<void>();

  search = '';
}

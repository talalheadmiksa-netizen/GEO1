import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppRole, UserItem } from '../models/user.models';

@Component({
  selector: 'app-user-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div class="w-full max-w-xl bg-white rounded-2xl shadow-xl overflow-hidden">
        <div class="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-gray-900">
              {{ user ? 'Edit User' : 'Create User' }}
            </h2>
            <p class="text-xs text-gray-400 mt-0.5">
              {{ user ? 'Update user details and role' : 'Create internal user account' }}
            </p>
          </div>

          <button
            type="button"
            class="h-8 w-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200"
            (click)="close.emit()">
            ✕
          </button>
        </div>

        <form class="p-5 space-y-4" (ngSubmit)="submit()">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">Full Name</label>
              <input
                [(ngModel)]="form.fullName"
                name="fullName"
                required
                class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">Username</label>
              <input
                [(ngModel)]="form.userName"
                name="userName"
                class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">Email</label>
            <input
              [(ngModel)]="form.email"
              name="email"
              type="email"
              required
              class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
          </div>

          <div *ngIf="!user">
            <label class="block text-xs font-semibold text-gray-500 mb-1">Password</label>
            <input
              [(ngModel)]="form.password"
              name="password"
              type="password"
              required
              class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            <p class="text-xs text-gray-400 mt-1">Minimum 8 characters. Example: Admin&#64;12345</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">Role</label>
              <select
                [(ngModel)]="form.role"
                name="role"
                required
                class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none">
                <option value="Admin">Admin</option>
                <option value="ViewUser">View User</option>
              </select>
            </div>

            <div *ngIf="user" class="flex items-end">
              <label class="h-11 flex items-center gap-2 text-sm text-gray-700">
                <input
                  [(ngModel)]="form.isActive"
                  name="isActive"
                  type="checkbox"
                  class="rounded border-gray-300" />
                Active User
              </label>
            </div>
          </div>

          <div class="pt-3 flex justify-end gap-2">
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200"
              (click)="close.emit()">
              Cancel
            </button>

            <button
              type="submit"
              class="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60 hover:bg-blue-700"
              [disabled]="saving">
              {{ saving ? 'Saving...' : 'Save' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class UserFormModalComponent implements OnChanges {
  @Input() user: UserItem | null = null;
  @Input() saving = false;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  form = {
    fullName: '',
    email: '',
    userName: '',
    password: '',
    role: 'ViewUser' as AppRole,
    isActive: true
  };

  ngOnChanges(): void {
    if (this.user) {
      this.form = {
        fullName: this.user.fullName ?? '',
        email: this.user.email ?? '',
        userName: this.user.userName ?? '',
        password: '',
        role: (this.user.roles?.[0] ?? 'ViewUser') as AppRole,
        isActive: this.user.isActive
      };
      return;
    }

    this.form = {
      fullName: '',
      email: '',
      userName: '',
      password: '',
      role: 'ViewUser',
      isActive: true
    };
  }

  submit(): void {
    this.save.emit(this.form);
  }
}

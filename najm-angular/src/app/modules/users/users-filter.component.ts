import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppRole, UsersListFilter } from '../../features/users/models/user.models';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';

interface SelectOption<T = string | boolean> {
  id: T;
  name: string;
}

@Component({
  selector: 'app-users-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent],
  template: `
    <section class="bg-[#F3F3F3] rounded-2xl border border-gray-100 shadow-sm p-5">
      <div class="grid gap-3 items-end" style="grid-template-columns: repeat(3, minmax(0,1fr)) auto auto">

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">Search</span>
          <input
            [(ngModel)]="search"
            (keyup.enter)="emit()"
            type="text"
            placeholder="Name, email or username"
            class="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-50 focus:border-emerald-400" />
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">Role</span>
          <app-custom-select
            [(ngModel)]="selectedRole"
            (ngModelChange)="onRoleChange($event)"
            [options]="roleOptions"
            labelKey="name"
            valueKey="id"
            placeholder="All Roles">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">Status</span>
          <app-custom-select
            [(ngModel)]="selectedStatus"
            (ngModelChange)="onStatusChange($event)"
            [options]="statusOptions"
            labelKey="name"
            valueKey="id"
            placeholder="All Statuses">
          </app-custom-select>
        </label>

        <button type="button" (click)="emit()"
          class="h-10 px-5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          Apply
        </button>

        <button type="button" (click)="reset()"
          class="h-10 px-5 bg-gray-900 hover:bg-black text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          Reset
        </button>

      </div>
    </section>
  `
})
export class UsersFilterComponent {
  @Output() filterChange = new EventEmitter<UsersListFilter>();
  @Output() filterReset = new EventEmitter<void>();

  search = '';
  selectedRole: AppRole | '' = '';
  selectedStatus: boolean | null = null;

  readonly roleOptions: SelectOption<AppRole>[] = [
    { id: 'Admin', name: 'Admin' },
    { id: 'ViewUser', name: 'View User' }
  ];

  readonly statusOptions: SelectOption<boolean>[] = [
    { id: true, name: 'Active' },
    { id: false, name: 'Inactive' }
  ];

  onRoleChange(role: AppRole | ''): void {
    this.selectedRole = role;
    this.emit();
  }

  onStatusChange(status: boolean | null): void {
    this.selectedStatus = status;
    this.emit();
  }

  emit(): void {
    this.filterChange.emit({
      search: this.search || undefined,
      role: this.selectedRole || undefined,
      isActive: this.selectedStatus
    });
  }

  reset(): void {
    this.search = '';
    this.selectedRole = '';
    this.selectedStatus = null;
    this.filterReset.emit();
  }
}

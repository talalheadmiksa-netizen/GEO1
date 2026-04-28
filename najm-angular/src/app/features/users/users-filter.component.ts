import { Component, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AppRole, UsersListFilter } from '../../features/users/models/user.models';
import { CustomSelectComponent } from '../../ui-system/custom-select/custom-select.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { LanguageService } from '../../core/language.service';

interface SelectOption<T = string | boolean> {
  id: T;
  name: string;
}

@Component({
  selector: 'app-users-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, CustomSelectComponent, TranslatePipe],
  template: `
    <section class="bg-[#F3F3F3] rounded-2xl border border-gray-100 shadow-sm p-5">
      <div class="grid gap-3 items-end" style="grid-template-columns: repeat(3, minmax(0,1fr)) auto auto">

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'users.search' | translate }}</span>
          <input
            [(ngModel)]="search"
            (keyup.enter)="emit()"
            type="text"
            [placeholder]="ls.instant('users.searchPlaceholder')"
            class="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-emerald-50 focus:border-emerald-400" />
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-[#000000CC]">{{ 'users.role' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedRole"
            (ngModelChange)="onRoleChange($event)"
            [options]="roleOptions"
            labelKey="name"
            valueKey="id"
            [placeholder]="ls.instant('users.allRoles')">
          </app-custom-select>
        </label>

        <label class="flex flex-col gap-1.5">
          <span class="text-base font-semibold text-black/80">{{ 'users.status' | translate }}</span>
          <app-custom-select
            [(ngModel)]="selectedStatus"
            (ngModelChange)="onStatusChange($event)"
            [options]="statusOptions"
            labelKey="name"
            valueKey="id"
            [placeholder]="ls.instant('filter.allStatuses')">
          </app-custom-select>
        </label>

        <button type="button" (click)="emit()"
          class="h-10 px-5 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          {{ 'filter.apply' | translate }}
        </button>

        <button type="button" (click)="reset()"
          class="h-10 px-5 bg-gray-900 hover:bg-black text-white text-sm font-semibold
                 rounded-xl transition-colors duration-200 whitespace-nowrap">
          {{ 'filter.reset' | translate }}
        </button>

      </div>
    </section>
  `
})
export class UsersFilterComponent implements OnInit, OnDestroy {
  @Output() filterChange = new EventEmitter<UsersListFilter>();
  @Output() filterReset = new EventEmitter<void>();

  readonly ls = inject(LanguageService);
  private langSub?: Subscription;

  search = '';
  selectedRole: AppRole | '' = '';
  selectedStatus: boolean | null = null;

  roleOptions: SelectOption<AppRole>[] = [];
  statusOptions: SelectOption<boolean>[] = [];

  ngOnInit(): void {
    this.buildOptions();
    this.langSub = this.ls.translations$.subscribe(() => this.buildOptions());
  }

  ngOnDestroy(): void {
    this.langSub?.unsubscribe();
  }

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

  private buildOptions(): void {
    this.roleOptions = [
      { id: 'Admin', name: this.ls.instant('users.roleAdmin') },
      { id: 'ViewUser', name: this.ls.instant('users.roleViewUser') }
    ];

    this.statusOptions = [
      { id: true, name: this.ls.instant('users.statusActive') },
      { id: false, name: this.ls.instant('users.statusInactive') }
    ];
  }
}

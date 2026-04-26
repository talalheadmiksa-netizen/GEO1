import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppRole, UserItem } from '../models/user.models';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../core/language.service';

@Component({
  selector: 'app-user-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div class="w-full max-w-xl bg-white rounded-2xl shadow-xl overflow-hidden">
        <div class="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 class="text-base font-bold text-gray-900">
              {{ (user ? 'users.edit' : 'users.create') | translate }}
            </h2>
            <p class="text-xs text-gray-400 mt-0.5">
              {{ (user ? 'users.editSubtitle' : 'users.createSubtitle') | translate }}
            </p>
          </div>

          <button
            type="button"
            class="h-8 w-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 flex items-center justify-center"
            [title]="ls.instant('common.cancel')"
            (click)="close.emit()">
            <img src="assets/icons/x-close-gray.svg" class="w-3.5 h-3.5" alt="" />
          </button>
        </div>

        <form class="p-5 space-y-4" (ngSubmit)="submit()">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.fullName' | translate }}</label>
              <input
                [(ngModel)]="form.fullName"
                name="fullName"
                required
                [placeholder]="ls.instant('users.fullNamePlaceholder')"
                class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.userName' | translate }}</label>
              <input
                [(ngModel)]="form.userName"
                name="userName"
                [placeholder]="ls.instant('users.userNamePlaceholder')"
                class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.email' | translate }}</label>
            <input
              [(ngModel)]="form.email"
              name="email"
              type="email"
              required
              [placeholder]="ls.instant('users.emailPlaceholder')"
              class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
          </div>

          <div *ngIf="!user">
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.password' | translate }}</label>
            <input
              [(ngModel)]="form.password"
              name="password"
              type="password"
              required
              [placeholder]="ls.instant('users.passwordPlaceholder')"
              class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
            <p class="text-xs text-gray-400 mt-1">{{ 'users.passwordHint' | translate }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.role' | translate }}</label>
              <select
                [(ngModel)]="form.role"
                name="role"
                required
                class="w-full h-11 rounded-xl border border-gray-200 px-3 text-sm outline-none">
                <option value="Admin">{{ 'users.roleAdmin' | translate }}</option>
                <option value="ViewUser">{{ 'users.roleViewUser' | translate }}</option>
              </select>
            </div>

            <div *ngIf="user && !isCurrentUser" class="flex items-end">
              <label class="h-11 flex items-center gap-2 text-sm text-gray-700">
                <input
                  [(ngModel)]="form.isActive"
                  name="isActive"
                  type="checkbox"
                  class="rounded border-gray-300" />
                {{ 'users.activeUser' | translate }}
              </label>
            </div>
          </div>

          <div class="pt-3 flex justify-end gap-2">
            <button
              type="button"
              class="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200"
              (click)="close.emit()">
              {{ 'common.cancel' | translate }}
            </button>

            <button
              type="submit"
              class="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60 hover:bg-blue-700"
              [disabled]="saving">
              {{ saving ? ('users.saving' | translate) : ('common.save' | translate) }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class UserFormModalComponent implements OnChanges {
  readonly ls = inject(LanguageService);

  @Input() user: UserItem | null = null;
  @Input() saving = false;
  @Input() currentUserId: string | null = null;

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

  get isCurrentUser(): boolean {
    return !!this.currentUserId && this.user?.id === this.currentUserId;
  }
}

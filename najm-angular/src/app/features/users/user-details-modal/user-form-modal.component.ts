import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppRole, UserItem } from '../models/user.models';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../core/language.service';
import { FormValidation } from '../../../ui-system/form-validation';

const INPUT_BASE = 'w-full h-11 rounded-xl border px-3 text-sm outline-none transition-all duration-200';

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
            class="h-8 w-8 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
            [title]="ls.instant('common.cancel')"
            [disabled]="saving"
            (click)="close.emit()">
            <img src="assets/icons/x-close-gray.svg" class="w-3.5 h-3.5" alt="" />
          </button>
        </div>

        <form class="p-5 space-y-4" (ngSubmit)="submit()" novalidate>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.fullName' | translate }}</label>
              <input
                [(ngModel)]="form.fullName"
                name="fullName"
                [placeholder]="ls.instant('users.fullNamePlaceholder')"
                class="${INPUT_BASE}"
                [ngClass]="v.inputBorder(form.fullName)" />
              <span *ngIf="v.showError(form.fullName)" class="text-xs text-red-500 mt-1 block">{{ 'common.required' | translate }}</span>
            </div>

            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.userName' | translate }}</label>
              <input
                [(ngModel)]="form.userName"
                name="userName"
                [placeholder]="ls.instant('users.userNamePlaceholder')"
                class="${INPUT_BASE} border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.email' | translate }}</label>
            <input
              [(ngModel)]="form.email"
              name="email"
              type="email"
              [placeholder]="ls.instant('users.emailPlaceholder')"
              class="${INPUT_BASE}"
              [ngClass]="emailBorder()" />
            <span *ngIf="v.showError(form.email)" class="text-xs text-red-500 mt-1 block">{{ 'common.required' | translate }}</span>
            <span *ngIf="showEmailFormatError()" class="text-xs text-red-500 mt-1 block">{{ 'common.invalidEmail' | translate }}</span>
          </div>

          <div *ngIf="!user">
            <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.password' | translate }}</label>
            <input
              [(ngModel)]="form.password"
              name="password"
              type="password"
              [placeholder]="ls.instant('users.passwordPlaceholder')"
              class="${INPUT_BASE}"
              [ngClass]="v.inputBorder(form.password)" />
            <span *ngIf="v.showError(form.password)" class="text-xs text-red-500 mt-1 block">{{ 'common.required' | translate }}</span>
            <p *ngIf="!v.showError(form.password)" class="text-xs text-gray-400 mt-1">{{ 'users.passwordHint' | translate }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold text-gray-500 mb-1">{{ 'users.role' | translate }}</label>
              <select
                [(ngModel)]="form.role"
                name="role"
                required
                class="${INPUT_BASE}"
                [ngClass]="v.inputBorder(form.role)">
                <option value="Admin">{{ 'users.roleAdmin' | translate }}</option>
                <option value="ViewUser">{{ 'users.roleViewUser' | translate }}</option>
              </select>
              <span *ngIf="v.showError(form.role)" class="text-xs text-red-500 mt-1 block">{{ 'common.required' | translate }}</span>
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
              class="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed"
              [disabled]="saving"
              (click)="close.emit()">
              {{ 'common.cancel' | translate }}
            </button>

            <button
              type="submit"
              class="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed hover:bg-blue-700"
              [disabled]="saving">
              <span *ngIf="saving" class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0"></span>
              <img *ngIf="!saving && user" src="assets/icons/pencil-white.svg" class="w-4 h-4 shrink-0" alt="" />
              <img *ngIf="!saving && !user" src="assets/icons/plus-white.svg" class="w-4 h-4 shrink-0" alt="" />
              {{ saving ? ls.instant(user ? 'users.updating' : 'users.creating') : ls.instant(user ? 'users.updateBtn' : 'users.createBtn') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class UserFormModalComponent implements OnChanges {
  readonly ls = inject(LanguageService);
  private readonly validBorder = 'border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50';
  private readonly invalidBorder = 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-50';
  private readonly emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  readonly v = new FormValidation(
    this.validBorder
  );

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

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['user']) return;

    this.v.submitted = false;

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
    this.v.submitted = true;
    if (!this.isFormValid() || this.saving) return;

    this.save.emit(this.form);
  }

  private isFormValid(): boolean {
    return (
      !this.v.isBlank(this.form.fullName) &&
      !this.v.isBlank(this.form.email) &&
      !this.isEmailInvalid() &&
      !this.v.isBlank(this.form.role) &&
      (this.user ? true : !this.v.isBlank(this.form.password))
    );
  }

  emailBorder(): string {
    if (!this.v.submitted) return this.validBorder;
    return this.v.isBlank(this.form.email) || this.isEmailInvalid()
      ? this.invalidBorder
      : this.validBorder;
  }

  showEmailFormatError(): boolean {
    return this.v.submitted && this.isEmailInvalid();
  }

  private isEmailInvalid(): boolean {
    return !this.v.isBlank(this.form.email) && !this.emailPattern.test(this.form.email);
  }

  get isCurrentUser(): boolean {
    return !!this.currentUserId && this.user?.id === this.currentUserId;
  }
}

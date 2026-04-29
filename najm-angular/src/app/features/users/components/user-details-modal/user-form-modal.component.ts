import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppRole, UserItem } from '../../models/user.models';
import { TranslatePipe } from '../../../../shared/pipes/translate.pipe';
import { LanguageService } from '../../../../core/language.service';
import { FormValidation } from '../../../../ui-system/form-validation';

@Component({
  selector: 'app-user-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './user-form-modal.component.html'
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

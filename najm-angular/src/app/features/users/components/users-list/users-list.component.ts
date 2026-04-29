import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../../../layout/sidebar/sidebar.component';
import { UsersService } from '../../services/users.service';
import { UsersNavigationTabComponent } from '../users-navigation-tab/users-navigation-tab.component';
import { UserFormModalComponent } from '../user-details-modal/user-form-modal.component';
import { ResetPasswordModalComponent } from '../reset-password-modal/reset-password-modal.component';
import { DeleteUserConfirmationModalComponent } from '../delete-user-confirmation-modal/delete-user-confirmation-modal.component';
import { DeactivateUserConfirmationModalComponent } from '../deactivate-user-confirmation-modal/deactivate-user-confirmation-modal.component';
import { AppRole, UserItem, UsersListFilter } from '../../models/user.models';
import { UsersFilterComponent } from '../users-filter/users-filter.component';
import { LanguageService } from '../../../../core';
import { TranslatePipe } from '../../../../shared';
import { ToastService } from '../../../../ui-system';
import { AppPageHeaderComponent } from '../../../../layout/app-page-header/app-page-header.component';
import { AuthService } from '../../../auth/services/auth.service';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    UsersFilterComponent,
    UsersNavigationTabComponent,
    UserFormModalComponent,
    ResetPasswordModalComponent,
    DeleteUserConfirmationModalComponent,
    DeactivateUserConfirmationModalComponent,
    AppPageHeaderComponent,
    TranslatePipe,
  ],
  templateUrl: './users-list.component.html',
})
export class UsersListComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  readonly ls = inject(LanguageService);

  users: UserItem[] = [];
  loading = false;
  saving = false;

  currentPage = 1;
  totalPages = 1;
  totalCount = 0;
  pageSize = 10;

  dialogOpen = false;
  selectedUser: UserItem | null = null;

  resetPasswordDialogOpen = false;
  resetPasswordUser: UserItem | null = null;
  resetSaving = false;

  deleteConfirmOpen = false;
  deleteUserToConfirm: UserItem | null = null;
  deleteSaving = false;

  deactivateConfirmOpen = false;
  deactivateUserToConfirm: UserItem | null = null;
  deactivateSaving = false;

  private activeFilter: UsersListFilter = {};
  searchQuery = '';

  get currentUserId(): string | null {
    return this.auth.getCurrentUser()?.id ?? null;
  }

  get canManageUsers(): boolean {
    return this.auth.isAdmin();
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;

    this.usersService
      .getUsersPaginated({
        ...this.activeFilter,
        search: this.searchQuery || undefined,
        pageNumber: this.currentPage,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (result) => {
          this.users = result.items ?? [];
          this.totalCount = result.totalCount ?? 0;
          this.totalPages = Math.ceil(this.totalCount / this.pageSize) || 1;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
        },
      });
  }

  openCreate(): void {
    this.saving = false;
    this.selectedUser = null;
    this.dialogOpen = true;
  }

  openEdit(user: UserItem): void {
    this.saving = false;
    this.selectedUser = user;
    this.dialogOpen = true;
  }

  closeDialog(): void {
    if (this.saving) return;
    this.dialogOpen = false;
    this.selectedUser = null;
  }

  saveUser(value: {
    fullName: string;
    email: string;
    userName: string;
    password: string;
    role: AppRole;
    isActive: boolean;
  }): void {
    if (this.saving) return;

    this.saving = true;

    const request$ = this.selectedUser
      ? this.usersService.updateUser(this.selectedUser.id, {
          fullName: value.fullName,
          email: value.email,
          userName: value.userName,
          role: value.role as AppRole,
          isActive: this.isCurrentUser(this.selectedUser) ? true : value.isActive,
        })
      : this.usersService.createUser({
          fullName: value.fullName,
          email: value.email,
          userName: value.userName,
          password: value.password,
          role: value.role as AppRole,
          isActive: value.isActive,
        });

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.toast.success(
          this.ls.instant(this.selectedUser ? 'users.updateSuccess' : 'users.createSuccess'),
        );
        this.closeDialog();
        this.loadUsers();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(
          err?.error?.message ??
            this.ls.instant(this.selectedUser ? 'users.updateFail' : 'users.createFail'),
        );
      },
    });
  }

  toggleActive(user: UserItem): void {
    if (!this.canManageUsers || this.isCurrentUser(user)) return;

    if (user.isActive) {
      this.openDeactivateConfirm(user);
      return;
    }

    this.usersService.activateUser(user.id).subscribe({
      next: () => {
        this.toast.success(this.ls.instant('users.activateSuccess'));
        this.loadUsers();
      },
      error: () => this.toast.error(this.ls.instant('users.statusFail')),
    });
  }

  openDeactivateConfirm(user: UserItem): void {
    if (!this.canManageUsers || this.isCurrentUser(user)) return;

    this.deactivateUserToConfirm = user;
    this.deactivateConfirmOpen = true;
  }

  closeDeactivateConfirm(): void {
    if (this.deactivateSaving) return;
    this.deactivateConfirmOpen = false;
    this.deactivateUserToConfirm = null;
  }

  confirmDeactivateUser(): void {
    if (!this.deactivateUserToConfirm) return;
    if (!this.canManageUsers || this.isCurrentUser(this.deactivateUserToConfirm)) {
      this.closeDeactivateConfirm();
      return;
    }

    this.deactivateSaving = true;
    this.usersService.deactivateUser(this.deactivateUserToConfirm.id).subscribe({
      next: () => {
        this.deactivateSaving = false;
        this.toast.success(this.ls.instant('users.deactivateSuccess'));
        this.deactivateConfirmOpen = false;
        this.deactivateUserToConfirm = null;
        this.loadUsers();
      },
      error: () => {
        this.deactivateSaving = false;
        this.toast.error(this.ls.instant('users.statusFail'));
      },
    });
  }

  openResetPassword(user: UserItem): void {
    this.resetSaving = false;
    this.resetPasswordUser = user;
    this.resetPasswordDialogOpen = true;
  }

  closeResetPassword(): void {
    if (this.resetSaving) return;

    this.resetPasswordDialogOpen = false;
    this.resetPasswordUser = null;
    this.resetSaving = false;
  }

  saveResetPassword(newPassword: string): void {
    if (!this.resetPasswordUser) return;
    if (this.resetSaving) return;

    this.resetSaving = true;
    this.usersService.resetPassword(this.resetPasswordUser.id, newPassword).subscribe({
      next: () => {
        this.resetSaving = false;
        this.toast.success(this.ls.instant('users.resetPasswordSuccess'));
        this.closeResetPassword();
      },
      error: (err) => {
        this.resetSaving = false;
        this.toast.error(err?.error?.message ?? this.ls.instant('users.resetPasswordFail'));
      },
    });
  }

  openDeleteConfirm(user: UserItem): void {
    if (!this.canManageUsers || this.isCurrentUser(user)) return;

    this.deleteUserToConfirm = user;
    this.deleteConfirmOpen = true;
  }

  closeDeleteConfirm(): void {
    if (this.deleteSaving) return;
    this.deleteConfirmOpen = false;
    this.deleteUserToConfirm = null;
  }

  confirmDeleteUser(): void {
    if (!this.deleteUserToConfirm) return;
    if (!this.canManageUsers || this.isCurrentUser(this.deleteUserToConfirm)) {
      this.closeDeleteConfirm();
      return;
    }

    this.deleteSaving = true;
    this.usersService.deleteUser(this.deleteUserToConfirm.id).subscribe({
      next: () => {
        this.deleteSaving = false;
        this.toast.success(this.ls.instant('users.deleteSuccess'));
        this.deleteConfirmOpen = false;
        this.deleteUserToConfirm = null;
        if (this.users.length === 1 && this.currentPage > 1) {
          this.currentPage -= 1;
        }
        this.loadUsers();
      },
      error: () => {
        this.deleteSaving = false;
        this.toast.error(this.ls.instant('users.deleteFail'));
      },
    });
  }

  onFilterChange(filter: UsersListFilter): void {
    this.activeFilter = filter;
    this.searchQuery = filter.search ?? '';
    this.currentPage = 1;
    this.loadUsers();
  }

  onReset(): void {
    this.activeFilter = {};
    this.searchQuery = '';
    this.currentPage = 1;
    this.loadUsers();
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.loadUsers();
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadUsers();
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 1;
    this.loadUsers();
  }

  private isCurrentUser(user: UserItem): boolean {
    return !!this.currentUserId && user.id === this.currentUserId;
  }
}

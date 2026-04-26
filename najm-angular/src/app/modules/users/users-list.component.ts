import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { UsersService } from '../../features/users/services/users.service';
import { UsersNavigationTabComponent } from './users-navigation-tab.component';
import { UserFormModalComponent } from '../../features/users/user-details-modal/user-form-modal.component';
import { AppRole, UserItem, UsersListFilter } from '../../features/users/models/user.models';
import { UsersFilterComponent } from './users-filter.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    UsersFilterComponent,
    UsersNavigationTabComponent,
    UserFormModalComponent,
    TranslatePipe
  ],
  template: `
    <div class="flex h-screen overflow-hidden bg-[#f5f7fb]">
      <app-sidebar />

      <div class="flex-1 flex flex-col overflow-hidden">
        <header class="h-16 bg-white border-b border-gray-100 px-6 flex items-center shrink-0 shadow-sm">
          <div>
            <h1 class="text-lg font-bold text-gray-900">Users</h1>
            <p class="text-xs text-gray-400 mt-0.5">User management center</p>
          </div>
        </header>

        <main class="flex-1 flex flex-col overflow-hidden p-5 gap-4">
          <div class="shrink-0">
            <app-users-filter
              (filterChange)="onFilterChange($event)"
              (filterReset)="onReset()">
            </app-users-filter>
          </div>

          <div class="flex-1 min-h-0">
            <app-users-navigation-tab
              [users]="users"
              [loading]="loading"
              [currentPage]="currentPage"
              [totalPages]="totalPages"
              [totalCount]="totalCount"
              [pageSize]="pageSize"
              (emitSearch)="onSearch($event)"
              (pageChange)="onPageChange($event)"
              (pageSizeChange)="onPageSizeChange($event)"
              (refresh)="loadUsers()"
              (create)="openCreate()"
              (edit)="openEdit($event)"
              (toggleActive)="toggleActive($event)">
            </app-users-navigation-tab>
          </div>
        </main>
      </div>
    </div>

    <app-user-form-modal
      *ngIf="dialogOpen"
      [user]="selectedUser"
      [saving]="saving"
      (close)="closeDialog()"
      (save)="saveUser($event)">
    </app-user-form-modal>
  `
})
export class UsersListComponent implements OnInit {
  private readonly usersService = inject(UsersService);

  users: UserItem[] = [];
  loading = false;
  saving = false;

  currentPage = 1;
  totalPages = 1;
  totalCount = 0;
  pageSize = 10;

  dialogOpen = false;
  selectedUser: UserItem | null = null;

  private activeFilter: UsersListFilter = {};
  private searchQuery = '';

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;

    this.usersService.getUsersPaginated({
      ...this.activeFilter,
      search: this.searchQuery || undefined,
      pageNumber: this.currentPage,
      pageSize: this.pageSize
    }).subscribe({
      next: result => {
        const r = result as any;
        this.users = r.items ?? [];
        this.totalCount = r.totalCount ?? 0;
        this.totalPages = Math.ceil(this.totalCount / this.pageSize) || 1;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  openCreate(): void {
    this.selectedUser = null;
    this.dialogOpen = true;
  }

  openEdit(user: UserItem): void {
    this.selectedUser = user;
    this.dialogOpen = true;
  }

  closeDialog(): void {
    this.dialogOpen = false;
    this.selectedUser = null;
  }

  saveUser(value: any): void {
    this.saving = true;

    const request$ = this.selectedUser
      ? this.usersService.updateUser(this.selectedUser.id, {
          fullName: value.fullName,
          email: value.email,
          userName: value.userName,
          role: value.role as AppRole,
          isActive: value.isActive
        })
      : this.usersService.createUser({
          fullName: value.fullName,
          email: value.email,
          userName: value.userName,
          password: value.password,
          role: value.role as AppRole,
          isActive: value.isActive
        });

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.closeDialog();
        this.loadUsers();
      },
      error: () => {
        this.saving = false;
      }
    });
  }

  toggleActive(user: UserItem): void {
    const request$ = user.isActive
      ? this.usersService.deactivateUser(user.id)
      : this.usersService.activateUser(user.id);

    request$.subscribe(() => this.loadUsers());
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
}

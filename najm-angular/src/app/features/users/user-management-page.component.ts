import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { AppRole, AuthUser } from '../../core/auth.service';
import { SaveUserRequest, UserManagementService } from '../../core/user-management.service';
import { FormValidation } from '../../ui-system/form-validation';

interface UserFormModel {
  id?: string;
  fullName: string;
  email: string;
  password: string;
  role: AppRole;
  isActive: boolean;
}

@Component({
  selector: 'app-user-management-page',
  standalone: true,
  imports: [CommonModule, FormsModule, SidebarComponent],
  template: `
    <div class="flex min-h-screen bg-[#f5f7fb]">
      <app-sidebar />
      <main class="flex-1 p-6 overflow-auto">
        <header class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">User Management</h1>
            <p class="text-sm text-gray-500 mt-1">Manage internal Geo Locator access, roles, and account status.</p>
          </div>
          <button (click)="openCreate()" class="px-5 py-2.5 rounded-xl bg-[#2f7d57] text-white text-sm font-semibold shadow-sm hover:bg-[#27694a] transition">+ Add User</button>
        </header>

        <section class="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6">
          <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div class="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 class="text-sm font-bold text-gray-800">Internal Users</h2>
                <p class="text-xs text-gray-400 mt-0.5">Admin can edit; ViewUser can only view Geo Locator data.</p>
              </div>
              <span class="text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700">{{ users.length }} users</span>
            </div>

            <div *ngIf="error" class="m-5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm px-4 py-3">{{ error }}</div>
            <div *ngIf="loading" class="p-8 text-center text-sm text-gray-500">Loading users...</div>

            <div *ngIf="!loading" class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead class="bg-gray-50 text-gray-500">
                  <tr>
                    <th class="text-left px-5 py-3 font-semibold">Name</th>
                    <th class="text-left px-5 py-3 font-semibold">Email</th>
                    <th class="text-left px-5 py-3 font-semibold">Role</th>
                    <th class="text-left px-5 py-3 font-semibold">Status</th>
                    <th class="text-right px-5 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  <tr *ngFor="let user of users" class="hover:bg-gray-50/80 transition">
                    <td class="px-5 py-4 font-semibold text-gray-800">{{ user.fullName }}</td>
                    <td class="px-5 py-4 text-gray-500">{{ user.email }}</td>
                    <td class="px-5 py-4"><span class="badge" [class.success]="user.roles.includes('Admin')">{{ user.roles[0] || 'ViewUser' }}</span></td>
                    <td class="px-5 py-4"><span class="badge" [class.success]="user.isActive" [class.danger]="!user.isActive">{{ user.isActive ? 'Active' : 'Inactive' }}</span></td>
                    <td class="px-5 py-4">
                      <div class="flex justify-end gap-2">
                        <button (click)="openEdit(user)" class="action-btn">Edit</button>
                        <button (click)="toggleStatus(user)" class="action-btn">{{ user.isActive ? 'Deactivate' : 'Activate' }}</button>
                        <button (click)="openReset(user)" class="action-btn danger">Reset</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <aside class="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 h-fit">
            <h2 class="text-lg font-bold text-gray-900">{{ form.id ? 'Edit User' : 'Add User' }}</h2>
            <p class="text-sm text-gray-500 mt-1 mb-5">Assign Admin or ViewUser based on POC permissions.</p>

            <form (ngSubmit)="saveUser()" class="space-y-4">
              <label class="form-field"><span>Full Name</span><input name="fullName" [(ngModel)]="form.fullName" required placeholder="Full name" /><span *ngIf="v.showError(model.subzoneId)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span></label>
              <label class="form-field"><span>Email</span><input name="email" type="email" [(ngModel)]="form.email" required placeholder="name@najm.com" /></label>
              <label class="form-field" *ngIf="!form.id"><span>Password</span><input name="password" type="password" [(ngModel)]="form.password" required placeholder="Minimum 8 characters" /><span *ngIf="v.showError(model.subzoneId)" class="text-xs text-red-500">{{ 'common.required' | translate }}</span></label>
              <label class="form-field"><span>Role</span><select name="role" [(ngModel)]="form.role"><option value="Admin">Admin - View + Edit</option><option value="ViewUser">ViewUser - View only</option></select></label>
              <label class="flex items-center gap-3 text-sm text-gray-700"><input type="checkbox" name="isActive" [(ngModel)]="form.isActive" class="w-4 h-4 accent-emerald-600" />Active account</label>
              <div class="flex gap-3 pt-2"><button type="submit" [disabled]="saving" class="flex-1 px-4 py-2.5 rounded-xl bg-[#2f7d57] text-white text-sm font-semibold hover:bg-[#27694a] disabled:opacity-50">{{ saving ? 'Saving...' : 'Save User' }}</button><button type="button" (click)="resetForm()" class="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50">Clear</button></div>
            </form>

            <div *ngIf="resetUser" class="mt-6 pt-5 border-t border-gray-100">
              <h3 class="text-sm font-bold text-gray-800">Reset Password</h3>
              <p class="text-xs text-gray-500 mt-1 mb-3">For {{ resetUser.email }}</p>
              <div class="flex gap-2"><input [(ngModel)]="newPassword" name="newPassword" type="password" placeholder="New password" class="flex-1 px-3 py-2 rounded-xl border border-gray-200 outline-none focus:border-emerald-400" /><button (click)="resetPassword()" class="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700">Reset</button></div>
            </div>
          </aside>
        </section>
      </main>
    </div>
  `,
  styles: [`
    .action-btn { padding: 0.45rem 0.75rem; border-radius: 0.75rem; border: 1px solid #e5e7eb; font-size: 0.75rem; font-weight: 700; color: #4b5563; background: white; transition: all .2s; }
    .action-btn:hover { background: #f9fafb; border-color: #d1d5db; }
    .action-btn.danger { color: #dc2626; }
    .form-field { display: block; }
    .form-field span { display: block; font-size: .8rem; font-weight: 700; color: #4b5563; margin-bottom: .4rem; }
    .form-field input, .form-field select { width: 100%; padding: .7rem .85rem; border-radius: .85rem; border: 1px solid #e5e7eb; outline: none; font-size: .9rem; }
    .form-field input:focus, .form-field select:focus { border-color: #34d399; box-shadow: 0 0 0 3px rgba(52, 211, 153, .12); }
  `]
})
export class UserManagementPageComponent implements OnInit {
  private readonly usersService = inject(UserManagementService);
  users: AuthUser[] = [];
  loading = false;
  saving = false;
  error = '';
  resetUser: AuthUser | null = null;
  newPassword = '';
  form: UserFormModel = this.getEmptyForm();
  readonly v = new FormValidation(
    'border-gray-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50'
  );
  ngOnInit(): void { this.loadUsers(); }

  loadUsers(): void {
    this.loading = true;
    this.error = '';
    this.usersService.getUsers().subscribe({
      next: users => { this.users = users; this.loading = false; },
      error: () => { this.error = 'Could not load users. Make sure backend API is running and your account has Admin role.'; this.loading = false; }
    });
  }

  openCreate(): void { this.resetForm(); }

  openEdit(user: AuthUser): void {
    this.form = { id: user.id, fullName: user.fullName, email: user.email, password: '', role: (user.roles[0] || 'ViewUser') as AppRole, isActive: user.isActive };
  }

  saveUser(): void {
    if (!this.form.fullName || !this.form.email || (!this.form.id && !this.form.password)) { this.error = 'Please fill all required fields.'; return; }
    this.saving = true;
    this.error = '';
    const payload: SaveUserRequest = { fullName: this.form.fullName, email: this.form.email, password: this.form.password, role: this.form.role, isActive: this.form.isActive };
    const request$ = this.form.id ? this.usersService.updateUser(this.form.id, payload) : this.usersService.createUser(payload);
    request$.subscribe({ next: () => { this.saving = false; this.resetForm(); this.loadUsers(); }, error: (err) => { this.saving = false; this.error = this.extractError(err); } });
  }

  toggleStatus(user: AuthUser): void {
    const request$ = user.isActive ? this.usersService.deactivateUser(user.id) : this.usersService.activateUser(user.id);
    request$.subscribe({ next: () => this.loadUsers(), error: () => this.error = 'Could not update user status.' });
  }

  openReset(user: AuthUser): void { this.resetUser = user; this.newPassword = ''; }

  resetPassword(): void {
    if (!this.resetUser || !this.newPassword) { this.error = 'Enter a new password.'; return; }
    this.usersService.resetPassword(this.resetUser.id, this.newPassword).subscribe({ next: () => { this.resetUser = null; this.newPassword = ''; }, error: (err) => this.error = this.extractError(err) });
  }

  resetForm(): void { this.form = this.getEmptyForm(); }
  private getEmptyForm(): UserFormModel { return { fullName: '', email: '', password: '', role: 'ViewUser', isActive: true }; }
  private extractError(err: any): string { const errors = err?.error; if (Array.isArray(errors)) return errors.map(x => x.description || x.code).join(', '); return errors?.message || 'Operation failed.'; }
}

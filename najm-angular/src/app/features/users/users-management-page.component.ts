import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UsersService } from './services/users.service';
import { UserFormModalComponent } from './user-details-modal/user-form-modal.component';
import { UsersTabComponent } from './users-tab.component';

@Component({
  selector: 'app-users-management',
  standalone: true,
  imports: [CommonModule, UsersTabComponent, UserFormModalComponent],
  template: `
  <button (click)="openCreate()">Add User</button>

  <app-users-tab
    [users]="users"
    (edit)="openEdit($event)">
  </app-users-tab>

  <app-user-form-modal
    *ngIf="dialogOpen"
    [user]="selectedUser"
    (close)="dialogOpen=false"
    (save)="save($event)">
  </app-user-form-modal>
  `
})
export class UsersManagementPageComponent implements OnInit {
  private usersService = inject(UsersService);

  users: any[] = [];
  dialogOpen = false;
  selectedUser: any = null;

  ngOnInit() {
    this.load();
  }

  load() {
    this.usersService.getUsersPaginated({}).subscribe((res:any)=>{
      this.users = res.items || [];
    });
  }

  openCreate() {
    this.selectedUser = null;
    this.dialogOpen = true;
  }

  openEdit(user:any) {
    this.selectedUser = user;
    this.dialogOpen = true;
  }

  save(data:any) {
    const req = this.selectedUser
      ? this.usersService.updateUser(this.selectedUser.id, data)
      : this.usersService.createUser(data);

    req.subscribe(()=>{
      this.dialogOpen = false;
      this.load();
    });
  }
}

import { TemplateRef } from '@angular/core';
import { TableColumn } from '../../ui-system/shared-table.component';
import { UserItem } from '../../features/users/models/user.models';

export const USERS_NAVIGATION_COLUMNS = (
  roleTpl: TemplateRef<any>,
  statusTpl: TemplateRef<any>,
  actionsTpl: TemplateRef<any>
): TableColumn<UserItem>[] => [
  {
    key: 'fullName',
    label: 'users.fullName',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: row => row.fullName || '-'
  },
  {
    key: 'email',
    label: 'users.email',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: row => row.email || '-'
  },
  {
    key: 'userName',
    label: 'users.userName',
    type: 'text',
    sortable: true,
    sortType: 'string',
    render: row => row.userName || '-'
  },
  {
    key: 'roles',
    label: 'users.role',
    type: 'custom',
    template: roleTpl,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'isActive',
    label: 'users.status',
    type: 'custom',
    template: statusTpl,
    sortable: true,
    sortType: 'string'
  },
  {
    key: 'actions',
    label: 'common.actions',
    type: 'custom',
    template: actionsTpl
  }
];

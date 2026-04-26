export type AppRole = 'Admin' | 'ViewUser';

export interface UserItem {
  id: string;
  fullName: string;
  email: string;
  userName: string;
  isActive: boolean;
  roles: AppRole[];
}

export interface UsersListFilter {
  search?: string;
  role?: AppRole | '';
  isActive?: boolean | null;
  pageNumber?: number;
  pageSize?: number;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  userName?: string;
  password: string;
  role: AppRole;
  isActive: boolean;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  userName?: string;
  role: AppRole;
  isActive: boolean;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
}

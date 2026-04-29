import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { HttpRequestService } from '../../../core/services/http-request.service';
import {
  CreateUserRequest,
  PagedResult,
  UpdateUserRequest,
  UserItem,
  UsersListFilter,
} from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpRequestService);

  getUsersPaginated(filter: UsersListFilter): Observable<PagedResult<UserItem>> {
    let params = new HttpParams();

    Object.entries(filter).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(this.toBackendParamName(key), String(value));
      }
    });

    return this.http.get<PagedResult<UserItem>>('/users/GetPagination', { params });
  }

  createUser(request: CreateUserRequest): Observable<UserItem> {
    return this.http.post<UserItem>('/users', request);
  }

  updateUser(id: string, request: UpdateUserRequest): Observable<UserItem> {
    return this.http.put<UserItem>(`/users/${id}`, request);
  }

  activateUser(id: string): Observable<UserItem> {
    return this.http.patch<UserItem>(`/users/${id}/activate`, {});
  }

  deactivateUser(id: string): Observable<UserItem> {
    return this.http.patch<UserItem>(`/users/${id}/deactivate`, {});
  }

  resetPassword(id: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`/users/${id}/reset-password`, { newPassword });
  }

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`/users/${id}`);
  }

  private toBackendParamName(key: string): string {
    const names: Record<string, string> = {
      search: 'Search',
      role: 'Role',
      isActive: 'IsActive',
      pageNumber: 'PageNumber',
      pageSize: 'PageSize',
    };

    return names[key] ?? key;
  }
}

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AppRole, AuthUser } from '../features/auth/services/auth.service';
import { AppConfigService } from './services/app-config.service';

export interface SaveUserRequest {
  fullName: string;
  email: string;
  password?: string;
  role: AppRole;
  isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class UserManagementService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  private get baseUrl(): string {
    return this.config.apiBaseUrl;
  }

  getUsers(): Observable<AuthUser[]> {
    return this.http.get<AuthUser[]>(`${this.baseUrl}/users`);
  }

  createUser(payload: SaveUserRequest): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.baseUrl}/users`, payload);
  }

  updateUser(id: string, payload: SaveUserRequest): Observable<AuthUser> {
    const { password: _password, ...request } = payload;
    return this.http.put<AuthUser>(`${this.baseUrl}/users/${id}`, request);
  }

  activateUser(id: string): Observable<AuthUser> {
    return this.http.patch<AuthUser>(`${this.baseUrl}/users/${id}/activate`, {});
  }

  deactivateUser(id: string): Observable<AuthUser> {
    return this.http.patch<AuthUser>(`${this.baseUrl}/users/${id}/deactivate`, {});
  }

  resetPassword(id: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/users/${id}/reset-password`, { newPassword });
  }
}
